/**
 * Format date to readable string
 */
export const formatDate = (date) => {
  if (!date) return 'N/A';
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

/**
 * Format date and time
 */
export const formatDateTime = (date) => {
  if (!date) return 'N/A';
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * Format timestamp to time ago
 */
export const timeAgo = (timestamp) => {
  if (!timestamp) return 'N/A';
  
  const now = new Date();
  const past = new Date(timestamp);
  const seconds = Math.floor((now - past) / 1000);

  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60,
  };

  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
    }
  }

  return 'Just now';
};

/**
 * Truncate hash for display
 */
export const truncateHash = (hash, startChars = 8, endChars = 8) => {
  if (!hash) return 'N/A';
  if (hash.length <= startChars + endChars) return hash;
  return `${hash.substring(0, startChars)}...${hash.substring(hash.length - endChars)}`;
};

/**
 * Copy text to clipboard
 */
export const copyToClipboard = (text) => {
  if (navigator.clipboard) {
    return navigator.clipboard.writeText(text);
  } else {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    return Promise.resolve();
  }
};

/**
 * Format percentage
 */
export const formatPercentage = (value) => {
  if (value === null || value === undefined) return '0%';
  return `${parseFloat(value).toFixed(2)}%`;
};

/**
 * Get status color
 */
export const getStatusColor = (status) => {
  const colors = {
    active: 'green',
    deleted: 'red',
    suspended: 'yellow',
    Present: 'green',
    Absent: 'red',
    Leave: 'yellow',
  };
  return colors[status] || 'gray';
};

/**
 * Get status badge class
 */
export const getStatusBadgeClass = (status) => {
  const classes = {
    active: 'badge badge-success',
    deleted: 'badge badge-danger',
    suspended: 'badge badge-warning',
    Present: 'badge badge-success',
    Absent: 'badge badge-danger',
    Leave: 'badge badge-warning',
  };
  return classes[status] || 'badge badge-info';
};

/**
 * Validate email
 */
export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

/**
 * Validate phone number
 */
export const validatePhone = (phone) => {
  const re = /^[0-9]{10,15}$/;
  return re.test(phone.replace(/[\s-]/g, ''));
};

/**
 * Generate random color
 */
export const generateColor = (seed) => {
  const colors = [
    '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'
  ];
  
  if (seed) {
    const index = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[index % colors.length];
  }
  
  return colors[Math.floor(Math.random() * colors.length)];
};

/**
 * Download JSON data as file
 */
export const downloadJSON = (data, filename = 'data.json') => {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Format blockchain difficulty
 */
export const formatDifficulty = (difficulty) => {
  return '0'.repeat(difficulty);
};

/**
 * Check if hash meets PoW difficulty
 */
export const meetsPoW = (hash, difficulty) => {
  if (!hash) return false;
  const target = '0'.repeat(difficulty);
  return hash.substring(0, difficulty) === target;
};

/**
 * Get attendance percentage color
 */
export const getAttendanceColor = (percentage) => {
  if (percentage >= 75) return 'text-green-600';
  if (percentage >= 50) return 'text-yellow-600';
  return 'text-red-600';
};

/**
 * Calculate attendance statistics
 */
export const calculateAttendanceStats = (attendanceRecords) => {
  const stats = {
    total: attendanceRecords.length,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
  };

  attendanceRecords.forEach((record) => {
    if (record.status === 'Present') stats.present++;
    else if (record.status === 'Absent') stats.absent++;
    else if (record.status === 'Leave') stats.leave++;
  });

  if (stats.total > 0) {
    stats.percentage = ((stats.present / stats.total) * 100).toFixed(2);
  }

  return stats;
};

/**
 * Debounce function
 */
export const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

/**
 * Get today's date string
 */
export const getTodayDateString = () => {
  return new Date().toLocaleDateString();
};

/**
 * Parse date string to Date object
 */
export const parseDate = (dateString) => {
  return new Date(dateString);
};

/**
 * Format number with commas
 */
export const formatNumber = (num) => {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

/**
 * Get initials from name
 */
export const getInitials = (name) => {
  if (!name) return '';
  const parts = name.split(' ');
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/**
 * Validate blockchain block structure
 */
export const validateBlockStructure = (block) => {
  const requiredFields = ['index', 'timestamp', 'transactions', 'previousHash', 'nonce', 'hash'];
  return requiredFields.every(field => block.hasOwnProperty(field));
};

/**
 * Export to CSV
 */
export const exportToCSV = (data, filename = 'export.csv') => {
  if (!data || data.length === 0) return;
  
  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => headers.map(header => {
      const value = row[header];
      // Escape commas and quotes
      if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    }).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}; 
