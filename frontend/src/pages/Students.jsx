import React, { useState, useEffect } from 'react';
import { 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiEye, 
  FiUsers,
  FiBook,
  FiLayers,
  FiAlertCircle,
  FiCheckCircle,
  FiMail,
  FiPhone,
  FiCalendar,
  FiAward
} from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import Loading from '../components/common/Loading';
import SearchBar from '../components/common/SearchBar';
import BlockCard from '../components/blockchain/BlockCard';
import ValidationStatus from '../components/blockchain/ValidationStatus';
import { studentAPI, classAPI, departmentAPI } from '../services/api';
import { 
  formatDateTime, 
  getStatusBadgeClass, 
  formatPercentage,
  getAttendanceColor,
  getInitials 
} from '../utils/helpers';
import { toast } from 'react-toastify';

const Students = () => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBlockchainModal, setShowBlockchainModal] = useState(false);
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [blockchainData, setBlockchainData] = useState(null);
  const [validationData, setValidationData] = useState(null);
  const [attendanceData, setAttendanceData] = useState(null);
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [filterClass, setFilterClass] = useState('all');
  const [searchType, setSearchType] = useState('name');
  const [formData, setFormData] = useState({
    studentId: '',
    studentName: '',
    rollNumber: '',
    email: '',
    phone: '',
    departmentId: '',
    classId: '',
    dateOfBirth: '',
    address: '',
    guardianName: '',
    guardianPhone: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (filterDepartment === 'all') {
      setFilteredStudents(students);
      setFilteredClasses(classes);
    } else {
      const deptStudents = students.filter(s => s.departmentId === filterDepartment);
      setFilteredStudents(deptStudents);
      setFilteredClasses(classes.filter(c => c.departmentId === filterDepartment));
      setFilterClass('all');
    }
  }, [filterDepartment, students, classes]);

  useEffect(() => {
    if (filterClass === 'all') {
      if (filterDepartment === 'all') {
        setFilteredStudents(students);
      } else {
        setFilteredStudents(students.filter(s => s.departmentId === filterDepartment));
      }
    } else {
      setFilteredStudents(students.filter(s => s.classId === filterClass));
    }
  }, [filterClass, students, filterDepartment]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [studentsRes, departmentsRes, classesRes] = await Promise.all([
        studentAPI.getAll(),
        departmentAPI.getAll({ status: 'active' }),
        classAPI.getAll({ status: 'active' })
      ]);
      
      setStudents(studentsRes.data.data || []);
      setFilteredStudents(studentsRes.data.data || []);
      setDepartments(departmentsRes.data.data || []);
      setClasses(classesRes.data.data || []);
      setFilteredClasses(classesRes.data.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredStudents(students);
      return;
    }

    try {
      let response;
      if (searchType === 'name') {
        response = await studentAPI.searchByName(searchTerm);
      } else {
        response = await studentAPI.searchByRoll(searchTerm);
      }
      setFilteredStudents(response.data.data || []);
    } catch (error) {
      console.error('Error searching students:', error);
      toast.error('Search failed');
    }
  };

  const handleDepartmentChange = (deptId) => {
    setFormData({ ...formData, departmentId: deptId, classId: '' });
    if (deptId) {
      const deptClasses = classes.filter(c => c.departmentId === deptId);
      setFilteredClasses(deptClasses);
    } else {
      setFilteredClasses(classes);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    
    if (!formData.studentId || !formData.studentName || !formData.rollNumber || 
        !formData.departmentId || !formData.classId) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await studentAPI.create(formData);
      toast.success('Student created successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchInitialData();
    } catch (error) {
      console.error('Error creating student:', error);
      toast.error(error.response?.data?.message || 'Failed to create student');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    try {
      await studentAPI.update(selectedStudent.studentId, {
        studentName: formData.studentName,
        rollNumber: formData.rollNumber,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        guardianName: formData.guardianName,
        guardianPhone: formData.guardianPhone,
        updatedBy: 'admin'
      });
      toast.success('Student updated successfully! (New block added)');
      setShowEditModal(false);
      setSelectedStudent(null);
      fetchInitialData();
    } catch (error) {
      console.error('Error updating student:', error);
      toast.error(error.response?.data?.message || 'Failed to update student');
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Are you sure you want to delete ${student.studentName}? This will add a deletion block to the blockchain.`)) {
      return;
    }

    try {
      await studentAPI.delete(student.studentId, 'admin');
      toast.success('Student marked as deleted! (Deletion block added)');
      fetchInitialData();
    } catch (error) {
      console.error('Error deleting student:', error);
      toast.error(error.response?.data?.message || 'Failed to delete student');
    }
  };

  const handleViewBlockchain = async (student) => {
    try {
      setSelectedStudent(student);
      setShowBlockchainModal(true);
      
      const [blockchainRes, validationRes] = await Promise.all([
        studentAPI.getBlockchain(student.studentId),
        studentAPI.validate(student.studentId)
      ]);
      
      setBlockchainData(blockchainRes.data.data);
      setValidationData(validationRes.data.data);
    } catch (error) {
      console.error('Error fetching blockchain:', error);
      toast.error('Failed to load blockchain data');
    }
  };

  const handleViewAttendance = async (student) => {
    try {
      setSelectedStudent(student);
      setShowAttendanceModal(true);
      
      const response = await studentAPI.getAttendance(student.studentId);
      setAttendanceData(response.data.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
      toast.error('Failed to load attendance data');
    }
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setFormData({
      studentId: student.studentId,
      studentName: student.studentName,
      rollNumber: student.rollNumber,
      email: student.email || '',
      phone: student.phone || '',
      departmentId: student.departmentId,
      classId: student.classId,
      dateOfBirth: student.dateOfBirth ? new Date(student.dateOfBirth).toISOString().split('T')[0] : '',
      address: student.address || '',
      guardianName: student.guardianName || '',
      guardianPhone: student.guardianPhone || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = (student) => {
    setSelectedStudent(student);
    setShowViewModal(true);
  };

  const resetForm = () => {
    setFormData({
      studentId: '',
      studentName: '',
      rollNumber: '',
      email: '',
      phone: '',
      departmentId: '',
      classId: '',
      dateOfBirth: '',
      address: '',
      guardianName: '',
      guardianPhone: ''
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading message="Loading students..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">Manage students and their attendance blockchain</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <FiPlus size={20} />
          <span>Add Student</span>
        </button>
      </div>

      {/* Filters and Search */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2 flex space-x-2">
            <select
              value={searchType}
              onChange={(e) => setSearchType(e.target.value)}
              className="input-field w-32"
            >
              <option value="name">Name</option>
              <option value="roll">Roll No.</option>
            </select>
            <SearchBar 
              onSearch={handleSearch}
              placeholder={`Search by ${searchType}...`}
              className="flex-1"
            />
          </div>
          <div>
            <select
              value={filterDepartment}
              onChange={(e) => setFilterDepartment(e.target.value)}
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
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="input-field"
              disabled={filterDepartment === 'all'}
            >
              <option value="all">All Classes</option>
              {filteredClasses.map(cls => (
                <option key={cls.classId} value={cls.classId}>
                  {cls.className}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Students List */}
      {filteredStudents.length === 0 ? (
        <Card>
          <div className="empty-state">
            <FiUsers className="empty-state-icon mx-auto" size={80} />
            <h3 className="empty-state-title">No Students Found</h3>
            <p className="empty-state-description">
              {students.length === 0 
                ? 'Create your first student to get started'
                : 'No students match your search or filter'}
            </p>
            {students.length === 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary"
              >
                <FiPlus className="inline mr-2" />
                Add Student
              </button>
            )}
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Class</th>
                  <th>Department</th>
                  <th>Attendance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student._id}>
                    <td>
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                          {getInitials(student.studentName)}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">{student.studentName}</p>
                          <p className="text-xs text-gray-500">{student.studentId}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-medium">{student.rollNumber}</td>
                    <td className="text-gray-600">{student.className}</td>
                    <td className="text-gray-600">{student.departmentName}</td>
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
                        <span className={`text-sm font-semibold ${getAttendanceColor(student.attendanceStats?.percentage || 0)}`}>
                          {formatPercentage(student.attendanceStats?.percentage || 0)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {student.attendanceStats?.present || 0}/{student.attendanceStats?.totalRecords || 0} Present
                      </p>
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(student.status)}>
                        {student.status}
                      </span>
                    </td>
                    <td>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openViewModal(student)}
                          className="text-blue-600 hover:text-blue-700"
                          title="View Details"
                        >
                          <FiEye size={18} />
                        </button>
                        <button
                          onClick={() => handleViewAttendance(student)}
                          className="text-green-600 hover:text-green-700"
                          title="View Attendance"
                        >
                          <FiAward size={18} />
                        </button>
                        <button
                          onClick={() => handleViewBlockchain(student)}
                          className="text-purple-600 hover:text-purple-700"
                          title="View Blockchain"
                        >
                          <HiOutlineCube size={18} />
                        </button>
                        {student.status === 'active' && (
                          <>
                            <button
                              onClick={() => openEditModal(student)}
                              className="text-gray-600 hover:text-gray-700"
                              title="Edit"
                            >
                              <FiEdit2 size={18} />
                            </button>
                            <button
                              onClick={() => handleDelete(student)}
                              className="text-red-600 hover:text-red-700"
                              title="Delete"
                            >
                              <FiTrash2 size={18} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Student Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetForm();
        }}
        title="Add New Student"
        size="large"
      >
        <form onSubmit={handleCreate}>
          <div className="space-y-4">
            {/* Basic Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Basic Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">
                    Student ID <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.studentId}
                    onChange={(e) => setFormData({ ...formData, studentId: e.target.value.toUpperCase() })}
                    className="input-field"
                    placeholder="e.g., STU001"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">
                    Student Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.studentName}
                    onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                    className="input-field"
                    placeholder="Full Name"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">
                    Roll Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value.toUpperCase() })}
                    className="input-field"
                    placeholder="e.g., 2024001"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
            </div>

            {/* Academic Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Academic Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.departmentId}
                    onChange={(e) => handleDepartmentChange(e.target.value)}
                    className="input-field"
                    required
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
                  <label className="form-label">
                    Class <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.classId}
                    onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                    className="input-field"
                    required
                    disabled={!formData.departmentId}
                  >
                    <option value="">Select Class</option>
                    {filteredClasses.map(cls => (
                      <option key={cls.classId} value={cls.classId}>
                        {cls.className}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Contact Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input-field"
                    placeholder="student@example.com"
                  />
                </div>
                <div>
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="input-field"
                    placeholder="123-456-7890"
                  />
                </div>
                <div className="col-span-2">
                  <label className="form-label">Address</label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="input-field"
                    rows="2"
                    placeholder="Full Address"
                  />
                </div>
              </div>
            </div>

            {/* Guardian Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Guardian Information</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label">Guardian Name</label>
                  <input
                    type="text"
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    className="input-field"
                    placeholder="Guardian Full Name"
                  />
                </div>
                <div>
                  <label className="form-label">Guardian Phone</label>
                  <input
                    type="tel"
                    value={formData.guardianPhone}
                    onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                    className="input-field"
                    placeholder="123-456-7890"
                  />
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <FiAlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-blue-800">
                  <p className="font-semibold mb-1">Blockchain Note:</p>
                  <p>Creating a student will generate a genesis block that links to the parent class's blockchain.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add Student
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Student Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedStudent(null);
        }}
        title="Update Student"
        size="large"
      >
        <form onSubmit={handleUpdate}>
          <div className="space-y-4">
            {/* Read-only fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Student ID</label>
                <input
                  type="text"
                  value={formData.studentId}
                  className="input-field bg-gray-100"
                  disabled
                />
              </div>
              <div>
                <label className="form-label">Department</label>
                <input
                  type="text"
                  value={departments.find(d => d.departmentId === formData.departmentId)?.departmentName || ''}
                  className="input-field bg-gray-100"
                  disabled
                />
              </div>
              <div>
                <label className="form-label">Class</label>
                <input
                  type="text"
                  value={classes.find(c => c.classId === formData.classId)?.className || ''}
                  className="input-field bg-gray-100"
                  disabled
                />
              </div>
            </div>

            {/* Editable fields */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Student Name</label>
                <input
                  type="text"
                  value={formData.studentName}
                  onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="form-label">Roll Number</label>
                <input
                  type="text"
                  value={formData.rollNumber}
                  onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value.toUpperCase() })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="form-label">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Phone</label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="input-field"
                />
              </div>
              <div className="col-span-2">
                <label className="form-label">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="input-field"
                  rows="2"
                />
              </div>
              <div>
                <label className="form-label">Guardian Name</label>
                <input
                  type="text"
                  value={formData.guardianName}
                  onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="form-label">Guardian Phone</label>
                <input
                  type="tel"
                  value={formData.guardianPhone}
                  onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <FiAlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-yellow-800">
                  <p className="font-semibold mb-1">Immutable Update:</p>
                  <p>Updating will create a new block in the blockchain. Previous data remains immutable.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Update Student
            </button>
          </div>
        </form>
      </Modal>

    {/* View Student Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedStudent(null);
        }}
        title="Student Details"
        size="large"
      >
        {selectedStudent && (
          <div className="space-y-6">
            {/* Student Header */}
            <div className="flex items-center space-x-4 pb-6 border-b">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                {getInitials(selectedStudent.studentName)}
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold text-gray-900">{selectedStudent.studentName}</h3>
                <p className="text-gray-600">{selectedStudent.rollNumber} | {selectedStudent.studentId}</p>
                <span className={getStatusBadgeClass(selectedStudent.status)}>
                  {selectedStudent.status}
                </span>
              </div>
            </div>

            {/* Academic Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Academic Information</h4>
              <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Department</label>
                  <p className="text-gray-900">{selectedStudent.departmentName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Class</label>
                  <p className="text-gray-900">{selectedStudent.className}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Enrollment Date</label>
                  <p className="text-gray-900">{formatDateTime(selectedStudent.enrollmentDate || selectedStudent.createdAt)}</p>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Contact Information</h4>
              <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                {selectedStudent.email && (
                  <div className="flex items-center space-x-2">
                    <FiMail className="text-gray-600" />
                    <div>
                      <label className="text-sm font-medium text-gray-600">Email</label>
                      <p className="text-gray-900">{selectedStudent.email}</p>
                    </div>
                  </div>
                )}
                {selectedStudent.phone && (
                  <div className="flex items-center space-x-2">
                    <FiPhone className="text-gray-600" />
                    <div>
                      <label className="text-sm font-medium text-gray-600">Phone</label>
                      <p className="text-gray-900">{selectedStudent.phone}</p>
                    </div>
                  </div>
                )}
                {selectedStudent.address && (
                  <div className="col-span-2">
                    <label className="text-sm font-medium text-gray-600">Address</label>
                    <p className="text-gray-900">{selectedStudent.address}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Guardian Information */}
            {(selectedStudent.guardianName || selectedStudent.guardianPhone) && (
              <div>
                <h4 className="font-semibold text-gray-900 mb-3">Guardian Information</h4>
                <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                  {selectedStudent.guardianName && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Guardian Name</label>
                      <p className="text-gray-900">{selectedStudent.guardianName}</p>
                    </div>
                  )}
                  {selectedStudent.guardianPhone && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Guardian Phone</label>
                      <p className="text-gray-900">{selectedStudent.guardianPhone}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Attendance Statistics */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-3">Attendance Statistics</h4>
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <p className="text-3xl font-bold text-blue-600">{selectedStudent.attendanceStats?.totalRecords || 0}</p>
                  <p className="text-sm text-gray-600">Total</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-3xl font-bold text-green-600">{selectedStudent.attendanceStats?.present || 0}</p>
                  <p className="text-sm text-gray-600">Present</p>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <p className="text-3xl font-bold text-red-600">{selectedStudent.attendanceStats?.absent || 0}</p>
                  <p className="text-sm text-gray-600">Absent</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <p className="text-3xl font-bold text-yellow-600">{selectedStudent.attendanceStats?.leave || 0}</p>
                  <p className="text-sm text-gray-600">Leave</p>
                </div>
              </div>
              <div className="mt-4 p-4 bg-purple-50 rounded-lg text-center">
                <p className="text-sm text-gray-600 mb-1">Attendance Percentage</p>
                <p className={`text-4xl font-bold ${getAttendanceColor(selectedStudent.attendanceStats?.percentage || 0)}`}>
                  {formatPercentage(selectedStudent.attendanceStats?.percentage || 0)}
                </p>
              </div>
            </div>

            {/* Blockchain Info */}
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h4 className="font-semibold text-purple-900 mb-3 flex items-center">
                <HiOutlineCube className="mr-2" />
                Blockchain Information
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-purple-700">Total Blocks:</span>
                  <span className="font-semibold text-purple-900">{selectedStudent.chainData?.totalBlocks || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-purple-700">Latest Hash:</span>
                  <span className="font-mono text-purple-900">{selectedStudent.chainData?.latestHash?.substring(0, 16)}...</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Attendance History Modal */}
      <Modal
        isOpen={showAttendanceModal}
        onClose={() => {
          setShowAttendanceModal(false);
          setSelectedStudent(null);
          setAttendanceData(null);
        }}
        title={`Attendance History - ${selectedStudent?.studentName}`}
        size="xlarge"
      >
        {attendanceData ? (
          <div className="space-y-6">
            {/* Statistics Summary */}
            <div className="grid grid-cols-5 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">{attendanceData.statistics?.total || 0}</p>
                <p className="text-sm text-gray-600">Total Records</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{attendanceData.statistics?.present || 0}</p>
                <p className="text-sm text-gray-600">Present</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-2xl font-bold text-red-600">{attendanceData.statistics?.absent || 0}</p>
                <p className="text-sm text-gray-600">Absent</p>
              </div>
              <div className="text-center p-4 bg-yellow-50 rounded-lg">
                <p className="text-2xl font-bold text-yellow-600">{attendanceData.statistics?.leave || 0}</p>
                <p className="text-sm text-gray-600">Leave</p>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <p className={`text-2xl font-bold ${getAttendanceColor(attendanceData.percentage || 0)}`}>
                  {formatPercentage(attendanceData.percentage || 0)}
                </p>
                <p className="text-sm text-gray-600">Percentage</p>
              </div>
            </div>

            {/* Attendance Records */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Attendance Records (Blockchain)</h4>
              {attendanceData.history && attendanceData.history.length > 0 ? (
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {attendanceData.history.map((record, index) => (
                    <div key={index} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                            record.status === 'Present' ? 'bg-green-100' :
                            record.status === 'Absent' ? 'bg-red-100' :
                            'bg-yellow-100'
                          }`}>
                            <span className={`text-2xl ${
                              record.status === 'Present' ? 'text-green-600' :
                              record.status === 'Absent' ? 'text-red-600' :
                              'text-yellow-600'
                            }`}>
                              {record.status === 'Present' ? '✓' : record.status === 'Absent' ? '✗' : '−'}
                            </span>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">
                              Block #{record.blockIndex}
                            </p>
                            <p className="text-sm text-gray-600">
                              {record.dateString} at {record.timeString}
                            </p>
                            {record.remarks && (
                              <p className="text-xs text-gray-500 mt-1">{record.remarks}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`badge ${
                            record.status === 'Present' ? 'badge-success' :
                            record.status === 'Absent' ? 'badge-danger' :
                            'badge-warning'
                          }`}>
                            {record.status}
                          </span>
                          <p className="text-xs text-gray-500 mt-1">
                            Nonce: {record.nonce}
                          </p>
                          <p className="text-xs text-gray-500 font-mono">
                            {record.blockHash?.substring(0, 12)}...
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FiCalendar size={48} className="mx-auto mb-3 text-gray-400" />
                  <p>No attendance records found</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <Loading message="Loading attendance data..." />
        )}
      </Modal>

      {/* Blockchain Explorer Modal */}
      <Modal
        isOpen={showBlockchainModal}
        onClose={() => {
          setShowBlockchainModal(false);
          setSelectedStudent(null);
          setBlockchainData(null);
          setValidationData(null);
        }}
        title={`Blockchain - ${selectedStudent?.studentName}`}
        size="xlarge"
      >
        {blockchainData ? (
          <div className="space-y-6">
            {/* Validation Status */}
            {validationData && (
              <div className="space-y-4">
                <ValidationStatus validation={validationData.studentChain} />
                
                {/* Parent Chain Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div className={`rounded-lg p-4 border ${
                    validationData.classChainValidation?.valid 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <h4 className="font-semibold mb-2 flex items-center">
                      <FiBook className="mr-2" />
                      Parent Class Chain
                    </h4>
                    <p className="text-sm">
                      {validationData.classChainValidation?.valid 
                        ? '✓ Valid and linked correctly'
                        : '✗ Invalid or broken link'}
                    </p>
                  </div>
                  <div className={`rounded-lg p-4 border ${
                    validationData.departmentChainValidation?.valid 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <h4 className="font-semibold mb-2 flex items-center">
                      <FiLayers className="mr-2" />
                      Parent Department Chain
                    </h4>
                    <p className="text-sm">
                      {validationData.departmentChainValidation?.valid 
                        ? '✓ Valid and linked correctly'
                        : '✗ Invalid or broken link'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Blockchain Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Chain Information</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Blocks</p>
                  <p className="text-xl font-bold text-gray-900">{blockchainData.blockchain?.chain?.length || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Difficulty</p>
                  <p className="text-xl font-bold text-gray-900">{blockchainData.blockchain?.difficulty || 4}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Attendance Records</p>
                  <p className="text-xl font-bold text-gray-900">
                    {blockchainData.blockchain?.chain?.filter(b => 
                      b.transactions?.some(t => t.type === 'attendance')
                    ).length || 0}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Chain Valid</p>
                  <p className="text-xl font-bold">
                    {validationData?.studentChain?.valid ? (
                      <span className="text-green-600">✓ Yes</span>
                    ) : (
                      <span className="text-red-600">✗ No</span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Blocks */}
            <div>
              <h4 className="font-semibold text-gray-900 mb-4">Blockchain Blocks</h4>
              <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {blockchainData.blockchain?.chain?.map((block, index) => (
                  <BlockCard 
                    key={index} 
                    block={block} 
                    difficulty={blockchainData.blockchain?.difficulty || 4}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <Loading message="Loading blockchain data..." />
        )}
      </Modal>
    </div>
  );
};

export default Students;