 
import React, { useState, useEffect } from 'react';
import { 
  FiPlus, 
  FiEdit2, 
  FiTrash2, 
  FiEye, 
  FiSearch,
  FiLayers,
  FiBook,
  FiUsers,
  FiCheckCircle,
  FiAlertCircle
} from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import Card from '../components/common/Card';
import Modal from '../components/common/Modal';
import Loading from '../components/common/Loading';
import SearchBar from '../components/common/SearchBar';
import BlockCard from '../components/blockchain/BlockCard';
import ValidationStatus from '../components/blockchain/ValidationStatus';
import { departmentAPI } from '../services/api';
import { formatDateTime, getStatusBadgeClass } from '../utils/helpers';
import { toast } from 'react-toastify';

const Departments = () => {
  const [departments, setDepartments] = useState([]);
  const [filteredDepartments, setFilteredDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showBlockchainModal, setShowBlockchainModal] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [blockchainData, setBlockchainData] = useState(null);
  const [validationData, setValidationData] = useState(null);
  const [formData, setFormData] = useState({
    departmentId: '',
    departmentName: '',
    description: ''
  });

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const response = await departmentAPI.getAll();
      setDepartments(response.data.data || []);
      setFilteredDepartments(response.data.data || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
      toast.error('Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredDepartments(departments);
      return;
    }

    try {
      const response = await departmentAPI.search(searchTerm);
      setFilteredDepartments(response.data.data || []);
    } catch (error) {
      console.error('Error searching departments:', error);
      toast.error('Search failed');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    
    if (!formData.departmentId || !formData.departmentName) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      await departmentAPI.create(formData);
      toast.success('Department created successfully!');
      setShowCreateModal(false);
      setFormData({ departmentId: '', departmentName: '', description: '' });
      fetchDepartments();
    } catch (error) {
      console.error('Error creating department:', error);
      toast.error(error.response?.data?.message || 'Failed to create department');
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    
    try {
      await departmentAPI.update(selectedDepartment.departmentId, {
        departmentName: formData.departmentName,
        description: formData.description,
        updatedBy: 'admin'
      });
      toast.success('Department updated successfully! (New block added)');
      setShowEditModal(false);
      setSelectedDepartment(null);
      fetchDepartments();
    } catch (error) {
      console.error('Error updating department:', error);
      toast.error(error.response?.data?.message || 'Failed to update department');
    }
  };

  const handleDelete = async (department) => {
    if (!window.confirm(`Are you sure you want to delete ${department.departmentName}? This will add a deletion block to the blockchain.`)) {
      return;
    }

    try {
      await departmentAPI.delete(department.departmentId, 'admin');
      toast.success('Department marked as deleted! (Deletion block added)');
      fetchDepartments();
    } catch (error) {
      console.error('Error deleting department:', error);
      toast.error(error.response?.data?.message || 'Failed to delete department');
    }
  };

  const handleViewBlockchain = async (department) => {
    try {
      setSelectedDepartment(department);
      setShowBlockchainModal(true);
      
      const [blockchainRes, validationRes] = await Promise.all([
        departmentAPI.getBlockchain(department.departmentId),
        departmentAPI.validate(department.departmentId)
      ]);
      
      setBlockchainData(blockchainRes.data.data);
      setValidationData(validationRes.data.data);
    } catch (error) {
      console.error('Error fetching blockchain:', error);
      toast.error('Failed to load blockchain data');
    }
  };

  const openEditModal = (department) => {
    setSelectedDepartment(department);
    setFormData({
      departmentId: department.departmentId,
      departmentName: department.departmentName,
      description: department.description || ''
    });
    setShowEditModal(true);
  };

  const openViewModal = async (department) => {
    try {
      const response = await departmentAPI.getStats(department.departmentId);
      setSelectedDepartment(response.data.data);
      setShowViewModal(true);
    } catch (error) {
      console.error('Error fetching department details:', error);
      toast.error('Failed to load department details');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading message="Loading departments..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">Manage academic departments and their blockchain</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <FiPlus size={20} />
          <span>Add Department</span>
        </button>
      </div>

      {/* Search Bar */}
      <Card>
        <SearchBar 
          onSearch={handleSearch}
          placeholder="Search departments by name..."
        />
      </Card>

      {/* Departments Grid */}
      {filteredDepartments.length === 0 ? (
        <Card>
          <div className="empty-state">
            <FiLayers className="empty-state-icon mx-auto" size={80} />
            <h3 className="empty-state-title">No Departments Found</h3>
            <p className="empty-state-description">
              {departments.length === 0 
                ? 'Create your first department to get started'
                : 'No departments match your search'}
            </p>
            {departments.length === 0 && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="btn-primary"
              >
                <FiPlus className="inline mr-2" />
                Create Department
              </button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDepartments.map((dept) => (
            <Card key={dept._id} hover className="relative">
              {/* Status Badge */}
              <div className="absolute top-4 right-4">
                <span className={getStatusBadgeClass(dept.status)}>
                  {dept.status}
                </span>
              </div>

              {/* Department Icon */}
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center mb-4">
                <FiLayers className="text-white" size={32} />
              </div>

              {/* Department Info */}
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                {dept.departmentName}
              </h3>
              <p className="text-sm text-gray-500 mb-1">ID: {dept.departmentId}</p>
              {dept.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {dept.description}
                </p>
              )}

              {/* Statistics */}
              <div className="grid grid-cols-3 gap-4 mb-4 pt-4 border-t border-gray-200">
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <FiBook className="text-blue-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{dept.stats?.totalClasses || 0}</p>
                  <p className="text-xs text-gray-600">Classes</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <FiUsers className="text-green-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{dept.stats?.totalStudents || 0}</p>
                  <p className="text-xs text-gray-600">Students</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center mb-1">
                    <HiOutlineCube className="text-purple-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{dept.chainData?.totalBlocks || 0}</p>
                  <p className="text-xs text-gray-600">Blocks</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-2">
                <button
                  onClick={() => openViewModal(dept)}
                  className="flex-1 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                >
                  <FiEye className="inline mr-1" size={16} />
                  View
                </button>
                <button
                  onClick={() => handleViewBlockchain(dept)}
                  className="flex-1 px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors text-sm font-medium"
                >
                  <HiOutlineCube className="inline mr-1" size={16} />
                  Blockchain
                </button>
                {dept.status === 'active' && (
                  <>
                    <button
                      onClick={() => openEditModal(dept)}
                      className="px-3 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <FiEdit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(dept)}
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

      {/* Create Department Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setFormData({ departmentId: '', departmentName: '', description: '' });
        }}
        title="Create New Department"
        size="medium"
      >
        <form onSubmit={handleCreate}>
          <div className="space-y-4">
            <div>
              <label className="form-label">
                Department ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.departmentId}
                onChange={(e) => setFormData({ ...formData, departmentId: e.target.value.toUpperCase() })}
                className="input-field"
                placeholder="e.g., CS, SE, EE"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Unique identifier for the department</p>
            </div>

            <div>
              <label className="form-label">
                Department Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.departmentName}
                onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
                className="input-field"
                placeholder="e.g., School of Computing"
                required
              />
            </div>

            <div>
              <label className="form-label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field"
                rows="3"
                placeholder="Brief description of the department"
              />
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <FiAlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-blue-800">
                  <p className="font-semibold mb-1">Blockchain Note:</p>
                  <p>Creating a department will generate a genesis block and start a new blockchain for this department.</p>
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
              Create Department
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Department Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedDepartment(null);
        }}
        title="Update Department"
        size="medium"
      >
        <form onSubmit={handleUpdate}>
          <div className="space-y-4">
            <div>
              <label className="form-label">Department ID</label>
              <input
                type="text"
                value={formData.departmentId}
                className="input-field bg-gray-100"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">ID cannot be changed</p>
            </div>

            <div>
              <label className="form-label">Department Name</label>
              <input
                type="text"
                value={formData.departmentName}
                onChange={(e) => setFormData({ ...formData, departmentName: e.target.value })}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="form-label">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field"
                rows="3"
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
              Update Department
            </button>
          </div>
        </form>
      </Modal>

      {/* View Department Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => {
          setShowViewModal(false);
          setSelectedDepartment(null);
        }}
        title="Department Details"
        size="large"
      >
        {selectedDepartment && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Department ID</label>
                <p className="text-lg font-semibold text-gray-900">{selectedDepartment.departmentId}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Department Name</label>
                <p className="text-lg font-semibold text-gray-900">{selectedDepartment.departmentName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <p>
                  <span className={getStatusBadgeClass(selectedDepartment.status)}>
                    {selectedDepartment.status}
                  </span>
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600">Created</label>
                <p className="text-gray-900">{formatDateTime(selectedDepartment.createdAt)}</p>
              </div>
            </div>

            {/* Statistics */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Statistics</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-white rounded-lg">
                  <FiBook className="text-blue-600 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-bold text-gray-900">{selectedDepartment.totalClasses || 0}</p>
                  <p className="text-sm text-gray-600">Total Classes</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg">
                  <FiUsers className="text-green-600 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-bold text-gray-900">{selectedDepartment.totalStudents || 0}</p>
                  <p className="text-sm text-gray-600">Total Students</p>
                </div>
                <div className="text-center p-4 bg-white rounded-lg">
                  <HiOutlineCube className="text-purple-600 mx-auto mb-2" size={24} />
                  <p className="text-2xl font-bold text-gray-900">{selectedDepartment.blockchain?.totalBlocks || 0}</p>
                  <p className="text-sm text-gray-600">Blockchain Blocks</p>
                </div>
              </div>
            </div>

            {/* Blockchain Info */}
            {selectedDepartment.blockchain && (
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <h4 className="font-semibold text-purple-900 mb-3 flex items-center">
                  <HiOutlineCube className="mr-2" />
                  Blockchain Information
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-purple-700">Latest Hash:</span>
                    <span className="font-mono text-purple-900">{selectedDepartment.blockchain.latestHash?.substring(0, 16)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">Is Valid:</span>
                    <span className="font-semibold">
                      {selectedDepartment.blockchain.isValid ? (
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
          setSelectedDepartment(null);
          setBlockchainData(null);
          setValidationData(null);
        }}
        title={`Blockchain - ${selectedDepartment?.departmentName}`}
        size="xlarge"
      >
        {blockchainData ? (
          <div className="space-y-6">
            {/* Validation Status */}
            {validationData && (
              <ValidationStatus validation={validationData.departmentChain} />
            )}

            {/* Blockchain Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Chain Information</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Total Blocks</p>
                  <p className="text-xl font-bold text-gray-900">{blockchainData.blockchain?.length || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Difficulty</p>
                  <p className="text-xl font-bold text-gray-900">{blockchainData.blockchain?.difficulty || 4}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Child Classes</p>
                  <p className="text-xl font-bold text-gray-900">{validationData?.classChains?.length || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Chain Valid</p>
                  <p className="text-xl font-bold">
                    {validationData?.departmentChain?.valid ? (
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

export default Departments;