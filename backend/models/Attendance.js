const mongoose = require('mongoose');

/**
 * Attendance Schema
 * Stores attendance metadata for quick queries and reporting
 * The actual immutable attendance records are in the student blockchain
 */
const AttendanceSchema = new mongoose.Schema(
  {
    attendanceId: {
      type: String,
      required: true,
      unique: true
    },
    // Student references
    studentId: {
      type: String,
      required: true,
      ref: 'Student'
    },
    studentName: {
      type: String,
      required: true
    },
    rollNumber: {
      type: String,
      required: true
    },
    // Class and Department references
    classId: {
      type: String,
      required: true,
      ref: 'Class'
    },
    className: {
      type: String,
      required: true
    },
    departmentId: {
      type: String,
      required: true,
      ref: 'Department'
    },
    departmentName: {
      type: String,
      required: true
    },
    // Attendance details
    status: {
      type: String,
      enum: ['Present', 'Absent', 'Leave'],
      required: true
    },
    date: {
      type: Date,
      required: true,
      default: Date.now
    },
    dateString: {
      type: String,
      required: true // Format: MM/DD/YYYY
    },
    timeString: {
      type: String,
      required: true // Format: HH:MM:SS
    },
    remarks: {
      type: String,
      default: ''
    },
    markedBy: {
      type: String,
      required: true,
      default: 'admin'
    },
    // Blockchain references
    blockchainData: {
      blockIndex: {
        type: Number,
        required: true
      },
      blockHash: {
        type: String,
        required: true
      },
      previousHash: {
        type: String,
        required: true
      },
      nonce: {
        type: Number,
        required: true
      },
      timestamp: {
        type: Number,
        required: true
      }
    },
    // Academic period
    academicYear: {
      type: String,
      default: function() {
        const year = new Date().getFullYear();
        return `${year}-${year + 1}`;
      }
    },
    semester: {
      type: String,
      default: 'Fall'
    }
  },
  {
    timestamps: true
  }
);

// Compound indexes for faster queries
AttendanceSchema.index({ studentId: 1, date: -1 });
AttendanceSchema.index({ classId: 1, date: -1 });
AttendanceSchema.index({ departmentId: 1, date: -1 });
AttendanceSchema.index({ dateString: 1 });
AttendanceSchema.index({ status: 1 });
AttendanceSchema.index({ studentId: 1, status: 1 });
AttendanceSchema.index({ classId: 1, dateString: 1 });
AttendanceSchema.index({ 'blockchainData.blockHash': 1 });

// Virtual for full student display
AttendanceSchema.virtual('studentDisplay').get(function() {
  return `${this.studentName} (${this.rollNumber})`;
});

// Virtual for date and time combined
AttendanceSchema.virtual('dateTimeDisplay').get(function() {
  return `${this.dateString} ${this.timeString}`;
});

// Static method to get attendance by student
AttendanceSchema.statics.getByStudent = function(studentId, limit = 50) {
  return this.find({ studentId })
    .sort({ date: -1 })
    .limit(limit);
};

// Static method to get attendance by class
AttendanceSchema.statics.getByClass = function(classId, dateString = null) {
  const query = { classId };
  if (dateString) {
    query.dateString = dateString;
  }
  return this.find(query).sort({ date: -1 });
};

// Static method to get attendance by department
AttendanceSchema.statics.getByDepartment = function(departmentId, dateString = null) {
  const query = { departmentId };
  if (dateString) {
    query.dateString = dateString;
  }
  return this.find(query).sort({ date: -1 });
};

// Static method to get attendance for a specific date
AttendanceSchema.statics.getByDate = function(dateString, classId = null) {
  const query = { dateString };
  if (classId) {
    query.classId = classId;
  }
  return this.find(query).sort({ timeString: -1 });
};

// Static method to get today's attendance
AttendanceSchema.statics.getTodayAttendance = function(classId = null) {
  const today = new Date().toLocaleDateString();
  return this.getByDate(today, classId);
};

// Static method to get attendance by date range
AttendanceSchema.statics.getByDateRange = function(startDate, endDate, studentId = null) {
  const query = {
    date: {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    }
  };
  if (studentId) {
    query.studentId = studentId;
  }
  return this.find(query).sort({ date: -1 });
};

// Static method to get attendance statistics for a student
AttendanceSchema.statics.getStudentStats = async function(studentId) {
  const records = await this.find({ studentId });
  
  const stats = {
    total: records.length,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0
  };
  
  records.forEach(record => {
    if (record.status === 'Present') stats.present++;
    else if (record.status === 'Absent') stats.absent++;
    else if (record.status === 'Leave') stats.leave++;
  });
  
  if (stats.total > 0) {
    stats.percentage = parseFloat(((stats.present / stats.total) * 100).toFixed(2));
  }
  
  return stats;
};

// Static method to get attendance statistics for a class
AttendanceSchema.statics.getClassStats = async function(classId, dateString = null) {
  const query = { classId };
  if (dateString) {
    query.dateString = dateString;
  }
  
  const records = await this.find(query);
  
  const stats = {
    total: records.length,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
    uniqueStudents: new Set()
  };
  
  records.forEach(record => {
    stats.uniqueStudents.add(record.studentId);
    if (record.status === 'Present') stats.present++;
    else if (record.status === 'Absent') stats.absent++;
    else if (record.status === 'Leave') stats.leave++;
  });
  
  stats.uniqueStudents = stats.uniqueStudents.size;
  
  if (stats.total > 0) {
    stats.percentage = parseFloat(((stats.present / stats.total) * 100).toFixed(2));
  }
  
  return stats;
};

// Static method to get attendance statistics for a department
AttendanceSchema.statics.getDepartmentStats = async function(departmentId, dateString = null) {
  const query = { departmentId };
  if (dateString) {
    query.dateString = dateString;
  }
  
  const records = await this.find(query);
  
  const stats = {
    total: records.length,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
    uniqueStudents: new Set(),
    uniqueClasses: new Set()
  };
  
  records.forEach(record => {
    stats.uniqueStudents.add(record.studentId);
    stats.uniqueClasses.add(record.classId);
    if (record.status === 'Present') stats.present++;
    else if (record.status === 'Absent') stats.absent++;
    else if (record.status === 'Leave') stats.leave++;
  });
  
  stats.uniqueStudents = stats.uniqueStudents.size;
  stats.uniqueClasses = stats.uniqueClasses.size;
  
  if (stats.total > 0) {
    stats.percentage = parseFloat(((stats.present / stats.total) * 100).toFixed(2));
  }
  
  return stats;
};

// Static method to search attendance records
AttendanceSchema.statics.searchAttendance = function(searchParams) {
  const query = {};
  
  if (searchParams.studentId) query.studentId = searchParams.studentId;
  if (searchParams.classId) query.classId = searchParams.classId;
  if (searchParams.departmentId) query.departmentId = searchParams.departmentId;
  if (searchParams.status) query.status = searchParams.status;
  if (searchParams.dateString) query.dateString = searchParams.dateString;
  if (searchParams.markedBy) query.markedBy = searchParams.markedBy;
  
  return this.find(query).sort({ date: -1 });
};

// Static method to get recent attendance
AttendanceSchema.statics.getRecentAttendance = function(limit = 100) {
  return this.find({})
    .sort({ date: -1, createdAt: -1 })
    .limit(limit);
};

// Pre-save middleware
AttendanceSchema.pre('save', function(next) {
  // Convert IDs to uppercase for consistency
  if (this.isModified('studentId')) {
    this.studentId = this.studentId.toUpperCase();
  }
  
  if (this.isModified('classId')) {
    this.classId = this.classId.toUpperCase();
  }
  
  if (this.isModified('departmentId')) {
    this.departmentId = this.departmentId.toUpperCase();
  }
  
  if (this.isModified('rollNumber')) {
    this.rollNumber = this.rollNumber.toUpperCase();
  }
  
  next();
});

// Post-save middleware to update student, class, and department statistics
AttendanceSchema.post('save', async function(doc) {
  try {
    const Student = mongoose.model('Student');
    const Class = mongoose.model('Class');
    const Department = mongoose.model('Department');
    
    // Update student attendance stats
    const student = await Student.findOne({ studentId: doc.studentId });
    if (student) {
      const stats = await mongoose.model('Attendance').getStudentStats(doc.studentId);
      await student.updateAttendanceStats(stats);
    }
    
    // Update class total attendance count
    const classDoc = await Class.findOne({ classId: doc.classId });
    if (classDoc) {
      const totalClassAttendance = await mongoose.model('Attendance').countDocuments({
        classId: doc.classId
      });
      classDoc.stats.totalAttendance = totalClassAttendance;
      await classDoc.save();
    }
    
    // Update department total attendance count
    const department = await Department.findOne({ departmentId: doc.departmentId });
    if (department) {
      const totalDeptAttendance = await mongoose.model('Attendance').countDocuments({
        departmentId: doc.departmentId
      });
      department.stats.totalAttendance = totalDeptAttendance;
      await department.save();
    }
  } catch (error) {
    console.error('Error updating attendance statistics:', error);
  }
});

// toJSON transformation
AttendanceSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

const Attendance = mongoose.model('Attendance', AttendanceSchema);

module.exports = Attendance;