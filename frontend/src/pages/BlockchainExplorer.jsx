 import React, { useState, useEffect } from 'react';
import { 
  FiLayers, 
  FiBook, 
  FiUsers,
  FiSearch,
  FiAlertCircle,
  FiCheckCircle,
  FiRefreshCw,
  FiShield
} from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import Card from '../components/common/Card';
import Loading from '../components/common/Loading';
import BlockCard from '../components/blockchain/BlockCard';
import ValidationStatus from '../components/blockchain/ValidationStatus';
import { 
  departmentAPI, 
  classAPI, 
  studentAPI 
} from '../services/api';
import { 
  formatNumber,
  truncateHash,
  downloadJSON 
} from '../utils/helpers';
import { toast } from 'react-toastify';

const BlockchainExplorer = () => {
  const [view, setView] = useState('overview'); // overview, department, class, student
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [blockchainData, setBlockchainData] = useState(null);
  const [validationData, setValidationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [systemStats, setSystemStats] = useState({
    totalDepartments: 0,
    totalClasses: 0,
    totalStudents: 0,
    totalBlocks: 0,
    totalAttendance: 0
  });

  useEffect(() => {
    fetchOverviewData();
  }, []);

  const fetchOverviewData = async () => {
    try {
      setLoading(true);
      const [deptRes, classRes, studentRes] = await Promise.all([
        departmentAPI.getAll(),
        classAPI.getAll(),
        studentAPI.getAll()
      ]);

      const depts = deptRes.data.data || [];
      const clss = classRes.data.data || [];
      const studs = studentRes.data.data || [];

      setDepartments(depts);
      setClasses(clss);
      setStudents(studs);

      // Calculate total blocks
      let totalBlocks = 0;
      let totalAttendance = 0;

      depts.forEach(dept => {
        totalBlocks += dept.chainData?.totalBlocks || 0;
      });

      clss.forEach(cls => {
        totalBlocks += cls.chainData?.totalBlocks || 0;
      });

      studs.forEach(stud => {
        totalBlocks += stud.chainData?.totalBlocks || 0;
        totalAttendance += stud.attendanceStats?.totalRecords || 0;
      });

      setSystemStats({
        totalDepartments: depts.length,
        totalClasses: clss.length,
        totalStudents: studs.length,
        totalBlocks: totalBlocks,
        totalAttendance: totalAttendance
      });
    } catch (error) {
      console.error('Error fetching overview:', error);
      toast.error('Failed to load blockchain overview');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDepartmentChain = async (department) => {
    try {
      setLoading(true);
      setView('department');
      setSelectedDepartment(department);

      const [blockchainRes, validationRes] = await Promise.all([
        departmentAPI.getBlockchain(department.departmentId),
        departmentAPI.validate(department.departmentId)
      ]);

      setBlockchainData(blockchainRes.data.data);
      setValidationData(validationRes.data.data);
    } catch (error) {
      console.error('Error fetching department blockchain:', error);
      toast.error('Failed to load department blockchain');
    } finally {
      setLoading(false);
    }
  };

  const handleViewClassChain = async (classItem) => {
    try {
      setLoading(true);
      setView('class');
      setSelectedClass(classItem);

      const [blockchainRes, validationRes] = await Promise.all([
        classAPI.getBlockchain(classItem.classId),
        classAPI.validate(classItem.classId)
      ]);

      setBlockchainData(blockchainRes.data.data);
      setValidationData(validationRes.data.data);
    } catch (error) {
      console.error('Error fetching class blockchain:', error);
      toast.error('Failed to load class blockchain');
    } finally {
      setLoading(false);
    }
  };

  const handleViewStudentChain = async (student) => {
    try {
      setLoading(true);
      setView('student');
      setSelectedStudent(student);

      const [blockchainRes, validationRes] = await Promise.all([
        studentAPI.getBlockchain(student.studentId),
        studentAPI.validate(student.studentId)
      ]);

      setBlockchainData(blockchainRes.data.data);
      setValidationData(validationRes.data.data);
    } catch (error) {
      console.error('Error fetching student blockchain:', error);
      toast.error('Failed to load student blockchain');
    } finally {
      setLoading(false);
    }
  };

  const handleValidateChain = async () => {
    if (!blockchainData) return;

    try {
      setValidating(true);
      let validationRes;

      if (view === 'department' && selectedDepartment) {
        validationRes = await departmentAPI.validate(selectedDepartment.departmentId);
      } else if (view === 'class' && selectedClass) {
        validationRes = await classAPI.validate(selectedClass.classId);
      } else if (view === 'student' && selectedStudent) {
        validationRes = await studentAPI.validate(selectedStudent.studentId);
      }

      if (validationRes) {
        setValidationData(validationRes.data.data);
        toast.success('Blockchain validated successfully!');
      }
    } catch (error) {
      console.error('Error validating blockchain:', error);
      toast.error('Validation failed');
    } finally {
      setValidating(false);
    }
  };

  const handleExportBlockchain = () => {
    if (!blockchainData) {
      toast.error('No blockchain data to export');
      return;
    }

    const filename = view === 'department' ? `${selectedDepartment.departmentId}_blockchain.json` :
                     view === 'class' ? `${selectedClass.classId}_blockchain.json` :
                     `${selectedStudent.studentId}_blockchain.json`;

    downloadJSON(blockchainData, filename);
    toast.success('Blockchain exported successfully!');
  };

  const handleBackToOverview = () => {
    setView('overview');
    setSelectedDepartment(null);
    setSelectedClass(null);
    setSelectedStudent(null);
    setBlockchainData(null);
    setValidationData(null);
  };

  if (loading && view === 'overview') {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading message="Loading blockchain explorer..." />
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="page-title">Blockchain Explorer</h1>
          <p className="page-subtitle">Explore the 3-layer hierarchical blockchain structure</p>
        </div>
        {view !== 'overview' && (
          <button
            onClick={handleBackToOverview}
            className="btn-secondary flex items-center space-x-2"
          >
            <FiRefreshCw size={18} />
            <span>Back to Overview</span>
          </button>
        )}
      </div>

      {view === 'overview' ? (
        <>
          {/* System Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm mb-1">Departments</p>
                  <p className="text-4xl font-bold">{systemStats.totalDepartments}</p>
                </div>
                <FiLayers size={40} className="text-blue-200" />
              </div>
            </Card>
            <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm mb-1">Classes</p>
                  <p className="text-4xl font-bold">{systemStats.totalClasses}</p>
                </div>
                <FiBook size={40} className="text-purple-200" />
              </div>
            </Card>
            <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm mb-1">Students</p>
                  <p className="text-4xl font-bold">{systemStats.totalStudents}</p>
                </div>
                <FiUsers size={40} className="text-green-200" />
              </div>
            </Card>
            <Card className="bg-gradient-to-br from-red-500 to-red-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-100 text-sm mb-1">Total Blocks</p>
                  <p className="text-4xl font-bold">{formatNumber(systemStats.totalBlocks)}</p>
                </div>
                <HiOutlineCube size={40} className="text-red-200" />
              </div>
            </Card>
            <Card className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-100 text-sm mb-1">Attendance</p>
                  <p className="text-4xl font-bold">{formatNumber(systemStats.totalAttendance)}</p>
                </div>
                <FiCheckCircle size={40} className="text-yellow-200" />
              </div>
            </Card>
          </div>

          {/* Blockchain Architecture */}
          <Card title="Blockchain Architecture" subtitle="3-Layer Hierarchical Structure">
            <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-lg p-8">
              <div className="flex items-center justify-center space-x-8">
                {/* Layer 1 */}
                <div className="text-center">
                  <div className="w-24 h-24 bg-blue-600 rounded-lg flex items-center justify-center mb-3 shadow-lg">
                    <FiLayers className="text-white" size={40} />
                  </div>
                  <p className="font-semibold text-gray-900">Layer 1</p>
                  <p className="text-sm text-gray-600">Department Chain</p>
                  <p className="text-xs text-gray-500 mt-1">Genesis: prev_hash = '0'</p>
                </div>

                <div className="text-4xl text-gray-400">→</div>

                {/* Layer 2 */}
                <div className="text-center">
                  <div className="w-24 h-24 bg-purple-600 rounded-lg flex items-center justify-center mb-3 shadow-lg">
                    <FiBook className="text-white" size={40} />
                  </div>
                  <p className="font-semibold text-gray-900">Layer 2</p>
                  <p className="text-sm text-gray-600">Class Chain</p>
                  <p className="text-xs text-gray-500 mt-1">Links to Department</p>
                </div>

                <div className="text-4xl text-gray-400">→</div>

                {/* Layer 3 */}
                <div className="text-center">
                  <div className="w-24 h-24 bg-green-600 rounded-lg flex items-center justify-center mb-3 shadow-lg">
                    <FiUsers className="text-white" size={40} />
                  </div>
                  <p className="font-semibold text-gray-900">Layer 3</p>
                  <p className="text-sm text-gray-600">Student Chain</p>
                  <p className="text-xs text-gray-500 mt-1">Links to Class</p>
                </div>

                <div className="text-4xl text-gray-400">→</div>

                {/* Attendance */}
                <div className="text-center">
                  <div className="w-24 h-24 bg-yellow-600 rounded-lg flex items-center justify-center mb-3 shadow-lg">
                    <HiOutlineCube className="text-white" size={40} />
                  </div>
                  <p className="font-semibold text-gray-900">Records</p>
                  <p className="text-sm text-gray-600">Attendance Blocks</p>
                  <p className="text-xs text-gray-500 mt-1">Immutable Records</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Department Blockchains */}
          <Card title="Department Blockchains" subtitle="Layer 1 - Top-level chains">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {departments.map(dept => (
                <div
                  key={dept._id}
                  className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 cursor-pointer hover:shadow-lg transition-all"
                  onClick={() => handleViewDepartmentChain(dept)}
                >
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                      <FiLayers className="text-white" size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{dept.departmentName}</h3>
                      <p className="text-sm text-gray-600">{dept.departmentId}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Blocks:</span>
                      <span className="font-semibold">{dept.chainData?.totalBlocks || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Child Classes:</span>
                      <span className="font-semibold">{dept.stats?.totalClasses || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Genesis Hash:</span>
                      <span className="font-mono text-xs">{truncateHash(dept.chainData?.genesisHash, 6, 4)}</span>
                    </div>
                  </div>
                  <button className="mt-4 w-full btn-primary text-sm">
                    Explore Chain →
                  </button>
                </div>
              ))}
            </div>
          </Card>

          {/* Security Features */}
          <Card title="Security Features" className="bg-gradient-to-br from-purple-50 to-pink-50">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiShield className="text-white" size={32} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">SHA-256 Hashing</h4>
                <p className="text-sm text-gray-600">
                  Every block is secured with cryptographic SHA-256 hashing algorithm
                </p>
              </div>
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <HiOutlineCube className="text-white" size={32} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Proof of Work</h4>
                <p className="text-sm text-gray-600">
                  Mining with difficulty level 4 ensures computational effort for each block
                </p>
              </div>
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiCheckCircle className="text-white" size={32} />
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Immutable Records</h4>
                <p className="text-sm text-gray-600">
                  Once written, attendance data cannot be altered or deleted
                </p>
              </div>
            </div>
          </Card>
        </>
      ) : (
        <>
          {/* Chain Details Header */}
          <Card>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className={`w-16 h-16 rounded-lg flex items-center justify-center ${
                  view === 'department' ? 'bg-blue-600' :
                  view === 'class' ? 'bg-purple-600' :
                  'bg-green-600'
                }`}>
                  {view === 'department' && <FiLayers className="text-white" size={32} />}
                  {view === 'class' && <FiBook className="text-white" size={32} />}
                  {view === 'student' && <FiUsers className="text-white" size={32} />}
                </div>
                <div>
                  <p className="text-sm text-gray-600">
                    {view === 'department' && 'Department Blockchain'}
                    {view === 'class' && 'Class Blockchain'}
                    {view === 'student' && 'Student Blockchain'}
                  </p>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {view === 'department' && selectedDepartment?.departmentName}
                    {view === 'class' && selectedClass?.className}
                    {view === 'student' && selectedStudent?.studentName}
                  </h2>
                </div>
              </div>
              <div className="flex space-x-3">
                <button
                  onClick={handleValidateChain}
                  disabled={validating}
                  className="btn-secondary flex items-center space-x-2"
                >
                  {validating ? (
                    <>
                      <FiRefreshCw className="animate-spin" size={18} />
                      <span>Validating...</span>
                    </>
                  ) : (
                    <>
                      <FiCheckCircle size={18} />
                      <span>Validate</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleExportBlockchain}
                  className="btn-primary flex items-center space-x-2"
                >
                  <HiOutlineCube size={18} />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>
          </Card>

          {loading ? (
            <Card>
              <Loading message="Loading blockchain data..." />
            </Card>
          ) : blockchainData ? (
            <>
              {/* Validation Status */}
              {validationData && (
                <div className="space-y-4">
                  {view === 'department' && (
                    <ValidationStatus validation={validationData.departmentChain} />
                  )}
                  {view === 'class' && (
                    <>
                      <ValidationStatus validation={validationData.classChain} />
                      <div className="grid grid-cols-2 gap-4">
                        <div className={`rounded-lg p-4 border ${
                          validationData.parentLink?.departmentChainValid 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-red-50 border-red-200'
                        }`}>
                          <h4 className="font-semibold mb-2 flex items-center">
                            <FiLayers className="mr-2" />
                            Parent Department Chain
                          </h4>
                          <p className="text-sm">
                            {validationData.parentLink?.departmentChainValid 
                              ? '✓ Valid and linked correctly'
                              : '✗ Invalid or broken link'}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                  {view === 'student' && (
                    <>
                      <ValidationStatus validation={validationData.studentChain} />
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
                    </>
                  )}
                </div>
              )}

              {/* Chain Information */}
              <Card title="Chain Information">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Total Blocks</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {blockchainData.blockchain?.chain?.length || 0}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Difficulty</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {blockchainData.blockchain?.difficulty || 4}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Chain Valid</p>
                    <p className="text-2xl font-bold">
                      {validationData ? (
                        validationData[view === 'department' ? 'departmentChain' : view === 'class' ? 'classChain' : 'studentChain']?.valid ? (
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-red-600">✗</span>
                        )
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Genesis Hash</p>
                    <p className="text-xs font-mono text-yellow-700">
                      {truncateHash(blockchainData.blockchain?.chain?.[0]?.hash, 8, 8)}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Latest Hash</p>
                    <p className="text-xs font-mono text-red-700">
                      {truncateHash(blockchainData.blockchain?.latestHash, 8, 8)}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Blocks */}
              <Card title="Blockchain Blocks" subtitle="Complete chain from genesis to latest">
                <div className="space-y-4 max-h-[600px] overflow-y-auto">
                  {blockchainData.blockchain?.chain?.map((block, index) => (
                    <BlockCard 
                      key={index} 
                      block={block} 
                      difficulty={blockchainData.blockchain?.difficulty || 4}
                    />
                  ))}
                </div>
              </Card>
            </>
          ) : (
            <Card>
              <div className="empty-state">
                <FiAlertCircle className="empty-state-icon mx-auto text-red-400" size={80} />
                <h3 className="empty-state-title">Failed to Load Blockchain</h3>
                <p className="empty-state-description">
                  Unable to retrieve blockchain data. Please try again.
                </p>
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default BlockchainExplorer;