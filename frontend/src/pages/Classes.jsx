import React, { useState, useEffect } from 'react';
import { 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiEye, 
  FiBook,
  FiUsers,
  FiLayers,
  FiAlertCircle,
  FiCheckCircle
} from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import Loading from '../components/common/Loading';
import SearchBar from '../components/common/SearchBar';
import BlockCard from '../components/blockchain/BlockCard';
import ValidationStatus from '../components/blockchain/ValidationStatus';
import { classAPI, departmentAPI } from '../services/api';
import { formatDateTime, getStatusBadgeClass } from '../utils/helpers';
import { toast } from 'react-toastify';

const Classes = () => {
  const [classes, setClasses] = useState([]);
  const [filteredClasses, setFilteredClasses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBlockchainModal, setShowBlockchainModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [blockchainData, setBlockchainData] = useState(null);
  const [validationData, setValidationData] = useState(null);
  const [filterDepartment, setFilterDepartment] = useState('all');
  const [formData, setFormData] = useState({
    classId: '',
    className: '',
    section: 'A',
    departmentId: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (filterDepartment === 'all') {
      setFilteredClasses(classes);
    } else {
      setFilteredClasses(classes.filter(c => c.departmentId === filterDepartment));
    }
  }, [filterDepartment, classes]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [classesRes, departmentsRes] = await Promise.all([
        classAPI.getAll(),
        departmentAPI.getAll({ status: 'active' })
      ]);
      
      setClasses(classesRes.data.data || []);
      setFilteredClasses(classesRes.data.data || []);
      setDepartments(departmentsRes.data.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load classes');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredClasses(classes);
      return;
    }

    try {
      const response = await classAPI.search(searchTerm);
      setFilteredClasses(response.data.data || []);
    } catch (error) {
      console.error('Error searching classes:', error);
      toast.error('Search failed');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    
    if (!formData.classId || !formData.className || !formData.departmentId) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await classAPI.create(formData);
      toast.success('Class created successfully!');
      setShowCreateModal(false);
      setFormData({ classId: '', className: '', section: 'A', departmentId: '' });
      fetchInitialData();
    } catch (error) {
      console.error('Error creating class:', error);
      toast.error(error.response?.data?.message || 'Failed to create class');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    try {
      await classAPI.update(selectedClass.classId, {
        className: formData.className,
        section: formData.section,
        updatedBy: 'admin'
      });
      toast.success('Class updated successfully! (New block added)');
      setShowEditModal(false);
      setSelectedClass(null);
      fetchInitialData();
    } catch (error) {
      console.error('Error updating class:', error);
      toast.error(error.response?.data?.message || 'Failed to update class');
    }
  };

  const handleDelete = async (classItem) => {
    if (!window.confirm(`Are you sure you want to delete ${classItem.className}? This will add a deletion block to the blockchain.`)) {
      return;
    }

    try {
      await classAPI.delete(classItem.classId, 'admin');
      toast.success('Class marked as deleted! (Deletion block added)');
      fetchInitialData();
    } catch (error) {
      console.error('Error deleting class:', error);
      toast.error(error.response?.data?.message || 'Failed to delete class');
    }
  };

  const handleViewBlockchain = async (classItem) => {
    try {
      setSelectedClass(classItem);
      setShowBlockchainModal(true);
      
      const [blockchainRes, validationRes] = await Promise.all([
        classAPI.getBlockchain(classItem.classId),
        classAPI.validate(classItem.classId)
      ]);
      
      setBlockchainData(blockchainRes.data.data);
      setValidationData(validationRes.data.data);
    } catch (error) {
      console.error('Error fetching blockchain:', error);
      toast.error('Failed to load blockchain data');
    }
  };

  const openEditModal = (classItem) => {
    setSelectedClass(classItem);
    setFormData({
      classId: classItem.classId,
      className: classItem.className,
      section: classItem.section || 'A',
      departmentId: classItem.departmentId
    });
    setShowEditModal(true);
  };

  const openViewModal = async (classItem) => {
    try {
      const response = await classAPI.getStats(classItem.classId);
      setSelectedClass(response.data.data);
      setShowViewModal(true);
    } catch (error) {
      console.error('Error fetching class details:', error);
      toast.error('Failed to load class details');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading message="Loading classes..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="page-title">Classes</h1>
          <p className="page-subtitle">Manage classes and their blockchain</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <FiPlus size={20} />
          <span>Add Class</span>
        </button>
      </div>

      {/* Filters and Search */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SearchBar 
            onSearch={handleSearch}
            placeholder="Search classes by name..."
          />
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
        </div>
      </Card>

      {/* Classes Grid */}
      {filteredClasses.length === 0 ? (
        <Card>
          <div className="empty-state">
            <FiBook className="empty-state-icon mx-auto" size={80} />
            <h3 className="empty-state-title">No Classes Found</h3>
            <p className="empty-state-description">
              {classes.length === 0 
                ? 'Create your first class to get started'
                : 'No classes match your search or filter'}
            </p>
            {classes.length === 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary"
              >
                <FiPlus className="inline mr-2" />
                Create Class
              </button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClasses.map((classItem) => (
            <Card key={classItem._id} hover className="relative">
              {/* Status Badge */}
              <div className="absolute top-4 right-4">
                <span className={getStatusBadgeClass(classItem.status)}>
                  {classItem.status}
                </span>
              </div>

              {/* Class Icon */}
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-lg flex items-center justify-center mb-4">
                <FiBook className="text-white" size={32} />
              </div>

              {/* Class Info */}
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                {classItem.className}
              </h3>
              <p className="text-sm text-gray-500 mb-1">
                ID: {classItem.classId} | Section: {classItem.section}
              </p>
              <div className="flex items-center text-sm text-gray-600 mb-4">
                <FiLayers className="mr-1" size={14} />
                {classItem.departmentName}
              </div>

              {/* Statistics */}
              <div className="grid grid-cols-2 gap-4 mb-4 pt-4 border-t border-gray-200">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <FiUsers className="text-green-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{classItem.stats?.totalStudents || 0}</p>
                  <p className="text-xs text-gray-600">Students</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <HiOutlineCube className="text-purple-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{classItem.chainData?.totalBlocks || 0}</p>
                  <p className="text-xs text-gray-600">Blocks</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={() => openViewModal(classItem)}
                  className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                >
                  <FiEye className="inline mr-1" size={16} />
                  View
                </button>
                <button
                  onClick={() => handleViewBlockchain(classItem)}
                  className="flex-1 px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors text-sm font-medium"
                >
                  <HiOutlineCube className="inline mr-1" size={16} />
                  Blockchain
                </button>
                {classItem.status === 'active' && (
                  <>
                    <button
                      onClick={() => openEditModal(classItem)}
                      className="px-3 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <FiEdit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(classItem)}
                      className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Class Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setFormData({ classId: '', className: '', section: 'A', departmentId: '' });
        }}
        title="Create New Class"
        size="medium"
      >
        <form onSubmit={handleCreate}>
          <div className="space-y-4">
            <div>
              <label className="form-label">
                Department <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.departmentId}
                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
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
                Class ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.classId}
                onChange={(e) => setFormData({ ...formData, classId: e.target.value.toUpperCase() })}
                className="input-field"
                placeholder="e.g., CS101, SE201"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Unique identifier for the class</p>
            </div>

            <div>
              <label className="form-label">
                Class Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.className}
                onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                className="input-field"
                placeholder="e.g., Introduction to Programming"
                required
              />
            </div>

            <div>
              <label className="form-label">Section</label>
              <input
                type="text"
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value.toUpperCase() })}
                className="input-field"
                placeholder="e.g., A, B, C"
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <FiAlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-blue-800">
                  <p className="font-semibold mb-1">Blockchain Note:</p>
                  <p>Creating a class will generate a genesis block that links to the parent department's blockchain.</p>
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
              Create Class
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Class Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedClass(null);
        }}
        title="Update Class"
        size="medium"
      >
        <form onSubmit={handleUpdate}>
          <div className="space-y-4">
            <div>
              <label className="form-label">Class ID</label>
              <input
                type="text"
                value={formData.classId}
                className="input-field bg-gray-100"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">ID cannot be changed</p>
            </div>

            <div>
              <label className="form-label">Department</label>
              <input
                type="text"
                value={departments.find(d => d.departmentId === formData.departmentId)?.departmentName || ''}
                className="input-field bg-gray-100"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Department cannot be changed</p>
            </div>

            <div>
              <label className="form-label">Class Name</label>
              <input
                type="text"
                value={formData.className}
                onChange={(e) => setFormData({ ...formData, className: e.target.value })}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="form-label">Section</label>
              <input
                type="text"
                value={formData.section}
                onChange={(e) => setFormData({ ...formData, section: e.target.value.toUpperCase() })}
                className="input-field"
              />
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
              Update Class
            </button>
          </div>
        </form>
      </Modal>

      {/* View Class Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedClass(null);
        }}
        title="Class Details"
        size="large"
      >
        {selectedClass && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Class ID</label>
                <p className="text-lg font-semibold text-gray-900">{selectedClass.classId}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Class Name</label>
                <p className="text-lg font-semibold text-gray-900">{selectedClass.className}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Section</label>
                <p className="text-lg font-semibold text-gray-900">{selectedClass.section || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Department</label>
                <p className="text-lg font-semibold text-gray-900">{selectedClass.departmentName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <p>
                  <span className={getStatusBadgeClass(selectedClass.status)}>
                    {selectedClass.status}
                  </span>
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Created</label>
                <p className="text-gray-900">{formatDateTime(selectedClass.createdAt)}</p>
              </div>
            </div>

            {/* Statistics */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Statistics</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-white rounded-lg">
                  <FiUsers className="text-green-600 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-bold text-gray-900">{selectedClass.totalStudents || 0}</p>
                  <p className="text-sm text-gray-600">Total Students</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg">
                  <FiCheckCircle className="text-blue-600 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-bold text-gray-900">{selectedClass.totalAttendance || 0}</p>
                  <p className="text-sm text-gray-600">Total Attendance</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg">
                  <HiOutlineCube className="text-purple-600 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-bold text-gray-900">{selectedClass.blockchain?.totalBlocks || 0}</p>
                  <p className="text-sm text-gray-600">Blockchain Blocks</p>
                </div>
              </div>
            </div>

            {/* Blockchain Info */}
            {selectedClass.blockchain && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h4 className="font-semibold text-purple-900 mb-3 flex items-center">
                  <HiOutlineCube className="mr-2" />
                  Blockchain Information
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-purple-700">Genesis Hash:</span>
                    <span className="font-mono text-purple-900">{selectedClass.blockchain.genesisHash?.substring(0, 16)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">Latest Hash:</span>
                    <span className="font-mono text-purple-900">{selectedClass.blockchain.latestHash?.substring(0, 16)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">Parent Hash:</span>
                    <span className="font-mono text-purple-900">{selectedClass.blockchain.parentHash?.substring(0, 16)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">Is Valid:</span>
                    <span className="font-semibold">
                      {selectedClass.blockchain.isValid ? (
                        <span className="text-green-600 flex items-center">
                          <FiCheckCircle className="mr-1" /> Valid
                        </span>
                      ) : (
                        <span className="text-red-600 flex items-center">
                          <FiAlertCircle className="mr-1" /> Invalid
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Blockchain Explorer Modal */}
      <Modal
        isOpen={showBlockchainModal}
        onClose={() => {
          setShowBlockchainModal(false);
          setSelectedClass(null);
          setBlockchainData(null);
          setValidationData(null);
        }}
        title={`Blockchain - ${selectedClass?.className}`}
        size="xlarge"
      >
        {blockchainData ? (
          <div className="space-y-6">
            {/* Validation Status */}
            {validationData && (
              <div className="space-y-4">
                <ValidationStatus validation={validationData.classChain} />
                
                {/* Parent Department Chain Status */}
                {validationData.parentLink && (
                  <div className={`rounded-lg p-4 border ${
                    validationData.parentLink.departmentChainValid 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <h4 className="font-semibold mb-2 flex items-center">
                      <FiLayers className="mr-2" />
                      Parent Department Chain
                    </h4>
                    <p className="text-sm">
                      {validationData.parentLink.departmentChainValid 
                        ? '✓ Parent department blockchain is valid'
                        : '✗ Parent department blockchain is invalid'}
                    </p>
                  </div>
                )}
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
                  <p className="text-sm text-gray-600">Child Students</p>
                  <p className="text-xl font-bold text-gray-900">{validationData?.studentChains?.length || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Chain Valid</p>
                  <p className="text-xl font-bold">
                    {validationData?.classChain?.valid ? (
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

export default Classes;