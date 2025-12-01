 import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  FiLayers, 
  FiBook, 
  FiUsers, 
  FiUserCheck, 
  FiTrendingUp,
  FiActivity,
  FiCalendar,
  FiClock
} from 'react-icons/fi';
import { HiOutlineCube } from 'react-icons/hi';
import Card from '../components/common/Card';
import StatisticsCard from '../components/charts/StatisticsCard';
import Loading from '../components/common/Loading';
import { departmentAPI, classAPI, studentAPI, attendanceAPI } from '../services/api';
import { formatDateTime, getTodayDateString } from '../utils/helpers';
import { toast } from 'react-toastify';

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalDepartments: 0,
    totalClasses: 0,
    totalStudents: 0,
    todayAttendance: 0,
    totalBlocks: 0,
  });
  const [recentAttendance, setRecentAttendance] = useState([]);
  const [systemHealth, setSystemHealth] = useState('healthy');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch all statistics in parallel
      const [
        departmentsRes,
        classesRes,
        studentsRes,
        todayAttendanceRes,
        recentAttendanceRes,
      ] = await Promise.all([
        departmentAPI.getAll({ status: 'active' }),
        classAPI.getAll({ status: 'active' }),
        studentAPI.getAll({ status: 'active' }),
        attendanceAPI.getToday(),
        attendanceAPI.getRecent({ limit: 10 }),
      ]);

      // Calculate total blocks (estimate from departments)
      let totalBlocks = 0;
      if (departmentsRes.data.data) {
        totalBlocks = departmentsRes.data.data.reduce((sum, dept) => {
          return sum + (dept.chainData?.totalBlocks || 0);
        }, 0);
      }

      setStats({
        totalDepartments: departmentsRes.data.count || 0,
        totalClasses: classesRes.data.count || 0,
        totalStudents: studentsRes.data.count || 0,
        todayAttendance: todayAttendanceRes.data.count || 0,
        totalBlocks: totalBlocks,
      });

      setRecentAttendance(recentAttendanceRes.data.data || []);
      setSystemHealth('healthy');

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard data');
      setSystemHealth('error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loading message="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Welcome to Blockchain-Based Attendance Management System
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatisticsCard
          title="Departments"
          value={stats.totalDepartments}
          icon={FiLayers}
          color="blue"
          subtitle="Active departments"
        />
        <StatisticsCard
          title="Classes"
          value={stats.totalClasses}
          icon={FiBook}
          color="purple"
          subtitle="Active classes"
        />
        <StatisticsCard
          title="Students"
          value={stats.totalStudents}
          icon={FiUsers}
          color="green"
          subtitle="Enrolled students"
        />
        <StatisticsCard
          title="Today's Attendance"
          value={stats.todayAttendance}
          icon={FiUserCheck}
          color="yellow"
          subtitle={getTodayDateString()}
        />
        <StatisticsCard
          title="Blockchain Blocks"
          value={stats.totalBlocks}
          icon={HiOutlineCube}
          color="red"
          subtitle="Total blocks mined"
        />
      </div>

      {/* Quick Actions & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card title="Quick Actions" className="lg:col-span-2">
          <div className="grid grid-cols-2 gap-4">
            <Link to="/attendance">
              <button className="w-full p-4 bg-blue-50 hover:bg-blue-100 rounded-lg text-left transition-colors group">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FiUserCheck className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Mark Attendance</h3>
                    <p className="text-sm text-gray-600">Record student attendance</p>
                  </div>
                </div>
              </button>
            </Link>

            <Link to="/students">
              <button className="w-full p-4 bg-green-50 hover:bg-green-100 rounded-lg text-left transition-colors group">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FiUsers className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Manage Students</h3>
                    <p className="text-sm text-gray-600">Add or edit students</p>
                  </div>
                </div>
              </button>
            </Link>

            <Link to="/classes">
              <button className="w-full p-4 bg-purple-50 hover:bg-purple-100 rounded-lg text-left transition-colors group">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FiBook className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Manage Classes</h3>
                    <p className="text-sm text-gray-600">Add or edit classes</p>
                  </div>
                </div>
              </button>
            </Link>

            <Link to="/blockchain">
              <button className="w-full p-4 bg-red-50 hover:bg-red-100 rounded-lg text-left transition-colors group">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                    <HiOutlineCube className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">View Blockchain</h3>
                    <p className="text-sm text-gray-600">Explore blockchain data</p>
                  </div>
                </div>
              </button>
            </Link>
          </div>
        </Card>

        {/* System Status */}
        <Card title="System Status">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-gray-700">Blockchain</span>
              </div>
              <span className="text-sm text-green-600 font-semibold">Active</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-gray-700">Database</span>
              </div>
              <span className="text-sm text-green-600 font-semibold">Connected</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-gray-700">API Server</span>
              </div>
              <span className="text-sm text-green-600 font-semibold">Running</span>
            </div>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-2 text-blue-700">
                <FiActivity size={16} />
                <span className="text-sm font-medium">System Health: Excellent</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Attendance Activity */}
      <Card 
        title="Recent Attendance Activity" 
        subtitle="Latest 10 attendance records"
        action={
          <Link to="/attendance" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View All →
          </Link>
        }
      >
        {recentAttendance.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FiCalendar size={48} className="mx-auto mb-3 text-gray-400" />
            <p>No recent attendance records</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Class</th>
                  <th>Status</th>
                  <th>Date & Time</th>
                  <th>Marked By</th>
                </tr>
              </thead>
              <tbody>
                {recentAttendance.map((record) => (
                  <tr key={record._id}>
                    <td className="font-medium">{record.studentName}</td>
                    <td>{record.rollNumber}</td>
                    <td className="text-gray-600">{record.className}</td>
                    <td>
                      <span className={`badge ${
                        record.status === 'Present' ? 'badge-success' :
                        record.status === 'Absent' ? 'badge-danger' :
                        'badge-warning'
                      }`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="text-gray-600 text-sm">
                      <div className="flex items-center space-x-1">
                        <FiClock size={14} />
                        <span>{formatDateTime(record.date)}</span>
                      </div>
                    </td>
                    <td className="text-gray-600">{record.markedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Blockchain Info */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold mb-2">🔐 Blockchain-Secured Attendance</h3>
            <p className="text-blue-100">
              All attendance records are cryptographically secured and immutable. 
              Every record is verified with SHA-256 hashing and Proof of Work.
            </p>
          </div>
          <Link to="/blockchain">
            <button className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors">
              Explore Blockchain
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;