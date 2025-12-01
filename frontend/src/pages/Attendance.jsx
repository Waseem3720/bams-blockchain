 
import React, { useState, useEffect } from 'react';
import { 
  FiUserCheck, 
  FiCheckCircle, 
  FiXCircle,
  FiCalendar,
  FiSearch,
  FiFilter,
  FiDownload,
  FiRefreshCw
} from 'react-icons/fi';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import Loading from '../components/common/Loading';
import { 
  attendanceAPI, 
  classAPI, 
  departmentAPI, 
  studentAPI 
} from '../services/api';
import { 
  formatDateTime, 
  getTodayDateString,
  getStatusBadgeClass,
  exportToCSV 
} from '../utils/helpers';
import { toast } from 'react-toastify';

const Attendance = () => {
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [marking, setMarking] = useState(false);
  const [attendanceData, setAttendanceData] = useState({});
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [historyFilter, setHistoryFilter] = useState({
    departmentId: 'all',
    classId: 'all',
    date: getTodayDateString()
  });
  const [todayStats, setTodayStats] = useState({
    total: 0,
    present: 0,
    absent: 0,
    leave: 0
  });

  useEffect(() => {
    fetchInitialData();
    fetchTodayStats();
  }, []);

  useEffect(() => {
    if (selectedDepartment) {
      const deptClasses = classes.filter(c => c.departmentId === selectedDepartment);
      setFilteredClasses(deptClasses);
      setSelectedClass('');
      setStudents([]);
    } else {
      setFilteredClasses([]);
      setSelectedClass('');
      setStudents([]);
    }
  }, [selectedDepartment, classes]);

  useEffect(() => {
    if (selectedClass) {
      fetchStudentsByClass(selectedClass);
    }
  }, [selectedClass]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [departmentsRes, classesRes] = await Promise.all([
        departmentAPI.getAll({ status: 'active' }),
        classAPI.getAll({ status: 'active' })
      ]);
      
      setDepartments(departmentsRes.data.data || []);
      setClasses(classesRes.data.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentsByClass = async (classId) => {
    try {
      setLoadingStudents(true);
      const response = await studentAPI.getByClass(classId, { status: 'active' });
      const studentsData = response.data.data || [];
      setStudents(studentsData);
      
      // Initialize attendance data with default "Present" for all students
      const initialAttendance = {};
      studentsData.forEach(student => {
        initialAttendance[student.studentId] = 'Present';
      });
      setAttendanceData(initialAttendance);
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoadingStudents(false);
    }
  };

  const fetchTodayStats = async () => {
    try {
      const response = await attendanceAPI.getToday();
      const records = response.data.data || [];
      
      const stats = {
        total: records.length,
        present: records.filter(r => r.status === 'Present').length,
        absent: records.filter(r => r.status === 'Absent').length,
        leave: records.filter(r => r.status === 'Leave').length
      };
      
      setTodayStats(stats);
    } catch (error) {
      console.error('Error fetching today stats:', error);
    }
  };

  const handleAttendanceChange = (studentId, status) => {
    setAttendanceData(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleMarkAll = (status) => {
    const updatedData = {};
    students.forEach(student => {
      updatedData[student.studentId] = status;
    });
    setAttendanceData(updatedData);
    toast.info(`All students marked as ${status}`);
  };

  const handleSubmitAttendance = async () => {
    if (!selectedClass || students.length === 0) {
      toast.error('Please select a class with students');
      return;
    }

    const attendanceRecords = students.map(student => ({
      studentId: student.studentId,
      status: attendanceData[student.studentId] || 'Present',
      remarks: '',
      markedBy: 'admin'
    }));

    if (!window.confirm(`Mark attendance for ${students.length} students?`)) {
      return;
    }

    try {
      setMarking(true);
      const response = await attendanceAPI.markBulk({
        attendanceRecords,
        markedBy: 'admin'
      });

      const { successful, failed } = response.data.data.results;
      
      if (failed.length === 0) {
        toast.success(`✓ Attendance marked for all ${successful.length} students!`);
      } else {
        toast.warning(`Marked ${successful.length} students. ${failed.length} failed.`);
      }

      // Refresh stats
      fetchTodayStats();
      
      // Reset form
      setSelectedDepartment('');
      setSelectedClass('');
      setStudents([]);
      setAttendanceData({});
    } catch (error) {
      console.error('Error marking attendance:', error);
      toast.error(error.response?.data?.message || 'Failed to mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const handleViewHistory = async () => {
    setShowHistoryModal(true);
    await fetchAttendanceHistory();
  };

  const fetchAttendanceHistory = async () => {
    try {
      let response;
      
      if (historyFilter.classId !== 'all') {
        response = await attendanceAPI.getByClass(historyFilter.classId, {
          date: historyFilter.date
        });
      } else if (historyFilter.departmentId !== 'all') {
        response = await attendanceAPI.getByDepartment(historyFilter.departmentId, {
          date: historyFilter.date
        });
      } else {
        response = await attendanceAPI.getByDate(historyFilter.date);
      }
      
      setAttendanceHistory(response.data.data || []);
    } catch (error) {
      console.error('Error fetching attendance history:', error);
      toast.error('Failed to load attendance history');
    }
  };

  const handleExportAttendance = () => {
    if (attendanceHistory.length === 0) {
      toast.error('No attendance data to export');
      return;
    }

    const exportData = attendanceHistory.map(record => ({
      Date: record.dateString,
      Time: record.timeString,
      'Student Name': record.studentName,
      'Roll Number': record.rollNumber,
      Class: record.className,
      Department: record.departmentName,
      Status: record.status,
      'Marked By': record.markedBy,
      Remarks: record.remarks || '-'
    }));

    exportToCSV(exportData, `attendance_${historyFilter.date}.csv`);
    toast.success('Attendance data exported!');
  };

  const getStatusCount = () => {
    const counts = { Present: 0, Absent: 0, Leave: 0 };
    Object.values(attendanceData).forEach(status => {
      if (counts[status] !== undefined) counts[status]++;
    });
    return counts;
  };

  const statusCounts = getStatusCount();

  return (
    <div className="space-y-6 fade-in">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="page-title">Mark Attendance</h1>
          <p className="page-subtitle">Record student attendance on the blockchain</p>
        </div>
        <button
          onClick={handleViewHistory}
          className="btn-primary flex items-center space-x-2"
        >
          <FiCalendar size={20} />
          <span>View History</span>
        </button>
      </div>

      {/* Today's Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm mb-1">Total Today</p>
              <p className="text-4xl font-bold">{todayStats.total}</p>
            </div>
            <FiUserCheck size={48} className="text-blue-200" />
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm mb-1">Present</p>
              <p className="text-4xl font-bold">{todayStats.present}</p>
            </div>
            <FiCheckCircle size={48} className="text-green-200" />
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm mb-1">Absent</p>
              <p className="text-4xl font-bold">{todayStats.absent}</p>
            </div>
            <FiXCircle size={48} className="text-red-200" />
          </div>
        </Card>
        <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm mb-1">Leave</p>
              <p className="text-4xl font-bold">{todayStats.leave}</p>
            </div>
            <FiCalendar size={48} className="text-yellow-200" />
          </div>
        </Card>
      </div>

      {/* Selection Form */}
      <Card title="Select Class" subtitle="Choose department and class to mark attendance">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="form-label">Department</label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="input-field"
              disabled={loading}
            >
              <option value="">Select Department</option>
              {departments.map(dept => (
                <option key={dept.departmentId} value={dept.departmentId}>
                  {dept.departmentName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input-field"
              disabled={!selectedDepartment || loading}
            >
              <option value="">Select Class</option>
              {filteredClasses.map(cls => (
                <option key={cls.classId} value={cls.classId}>
                  {cls.className} - Section {cls.section}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Students Attendance Table */}
      {loadingStudents ? (
        <Card>
          <Loading message="Loading students..." />
        </Card>
      ) : students.length > 0 ? (
        <>
          {/* Quick Actions */}
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex space-x-3">
                <button
                  onClick={() => handleMarkAll('Present')}
                  className="btn-success flex items-center space-x-2"
                >
                  <FiCheckCircle size={18} />
                  <span>Mark All Present</span>
                </button>
                <button
                  onClick={() => handleMarkAll('Absent')}
                  className="btn-danger flex items-center space-x-2"
                >
                  <FiXCircle size={18} />
                  <span>Mark All Absent</span>
                </button>
              </div>
              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-600">Present: {statusCounts.Present}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-gray-600">Absent: {statusCounts.Absent}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-gray-600">Leave: {statusCounts.Leave}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Attendance Table */}
          <Card title={`Students (${students.length})`} subtitle={getTodayDateString()}>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Roll Number</th>
                    <th>Student Name</th>
                    <th>Current Attendance %</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student, index) => (
                    <tr key={student._id}>
                      <td>{index + 1}</td>
                      <td className="font-medium">{student.rollNumber}</td>
                      <td className="font-semibold text-gray-900">{student.studentName}</td>
                      <td>
                        <div className="flex items-center space-x-2">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 w-24">
                            <div 
                              className={`h-2 rounded-full ${
                                student.attendanceStats?.percentage >= 75 ? 'bg-green-500' :
                                student.attendanceStats?.percentage >= 50 ? 'bg-yellow-500' :
                                'bg-red-500'
                              }`}
                              style={{ width: `${student.attendanceStats?.percentage || 0}%` }}
                            ></div>
                          </div>
                          <span className="text-sm font-medium">
                            {student.attendanceStats?.percentage?.toFixed(1) || 0}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleAttendanceChange(student.studentId, 'Present')}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              attendanceData[student.studentId] === 'Present'
                                ? 'bg-green-600 text-white shadow-md scale-105'
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            onClick={() => handleAttendanceChange(student.studentId, 'Absent')}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              attendanceData[student.studentId] === 'Absent'
                                ? 'bg-red-600 text-white shadow-md scale-105'
                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                            }`}
                          >
                            Absent
                          </button>
                          <button
                            onClick={() => handleAttendanceChange(student.studentId, 'Leave')}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${
                              attendanceData[student.studentId] === 'Leave'
                                ? 'bg-yellow-600 text-white shadow-md scale-105'
                                : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            }`}
                          >
                            Leave
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Submit Button */}
          <Card>
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                <p>Marking attendance will create <span className="font-semibold text-gray-900">{students.length} blockchain blocks</span></p>
                <p className="text-xs mt-1">Each attendance record is cryptographically secured and immutable</p>
              </div>
              <button
                onClick={handleSubmitAttendance}
                disabled={marking}
                className="btn-primary px-8 py-3 text-lg flex items-center space-x-2"
              >
                {marking ? (
                  <>
                    <FiRefreshCw className="animate-spin" size={20} />
                    <span>Mining Blocks...</span>
                  </>
                ) : (
                  <>
                    <FiUserCheck size={20} />
                    <span>Submit Attendance</span>
                  </>
                )}
              </button>
            </div>
          </Card>
        </>
      ) : selectedClass ? (
        <Card>
          <div className="empty-state">
            <FiUserCheck className="empty-state-icon mx-auto" size={80} />
            <h3 className="empty-state-title">No Students Found</h3>
            <p className="empty-state-description">
              This class doesn't have any active students yet
            </p>
          </div>
        </Card>
      ) : null}

      {/* Attendance History Modal */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => {
          setShowHistoryModal(false);
          setAttendanceHistory([]);
        }}
        title="Attendance History"
        size="xlarge"
      >
        <div className="space-y-6">
          {/* Filters */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="form-label">Department</label>
              <select
                value={historyFilter.departmentId}
                onChange={(e) => {
                  setHistoryFilter({ ...historyFilter, departmentId: e.target.value, classId: 'all' });
                  fetchAttendanceHistory();
                }}
                className="input-field"
              >
                <option value="all">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.departmentId} value={dept.departmentId}>
                    {dept.departmentName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">Class</label>
              <select
                value={historyFilter.classId}
                onChange={(e) => {
                  setHistoryFilter({ ...historyFilter, classId: e.target.value });
                  fetchAttendanceHistory();
                }}
                className="input-field"
                disabled={historyFilter.departmentId === 'all'}
              >
                <option value="all">All Classes</option>
                {classes
                  .filter(c => historyFilter.departmentId === 'all' || c.departmentId === historyFilter.departmentId)
                  .map(cls => (
                    <option key={cls.classId} value={cls.classId}>
                      {cls.className}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="form-label">Date</label>
              <input
                type="date"
                value={historyFilter.date}
                onChange={(e) => {
                  setHistoryFilter({ ...historyFilter, date: e.target.value });
                  fetchAttendanceHistory();
                }}
                className="input-field"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          {/* Export Button */}
          <div className="flex justify-between items-center">
            <p className="text-sm text-gray-600">
              Total Records: <span className="font-semibold">{attendanceHistory.length}</span>
            </p>
            <button
              onClick={handleExportAttendance}
              className="btn-secondary flex items-center space-x-2"
              disabled={attendanceHistory.length === 0}
            >
              <FiDownload size={18} />
              <span>Export to CSV</span>
            </button>
          </div>

          {/* History Table */}
          {attendanceHistory.length > 0 ? (
            <div className="overflow-x-auto max-h-[500px]">
              <table className="table">
                <thead className="sticky top-0 bg-gray-50">
                  <tr>
                    <th>Date & Time</th>
                    <th>Student</th>
                    <th>Roll Number</th>
                    <th>Class</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th>Marked By</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceHistory.map((record, index) => (
                    <tr key={index}>
                      <td className="text-sm">
                        <div>{record.dateString}</div>
                        <div className="text-xs text-gray-500">{record.timeString}</div>
                      </td>
                      <td className="font-medium">{record.studentName}</td>
                      <td>{record.rollNumber}</td>
                      <td className="text-gray-600">{record.className}</td>
                      <td className="text-gray-600">{record.departmentName}</td>
                      <td>
                        <span className={getStatusBadgeClass(record.status)}>
                          {record.status}
                        </span>
                      </td>
                      <td className="text-gray-600">{record.markedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <FiCalendar size={64} className="mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-medium">No attendance records found</p>
              <p className="text-sm">Try adjusting your filters</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default Attendance;