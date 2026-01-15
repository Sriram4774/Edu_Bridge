import React, { useEffect, useState } from 'react';
import { setupNotificationListener, registerForNotifications } from '../../services/notificationService';
import { useStore } from '../../store/useStore';
import { apiClient } from '../../lib/api-client';
import { 
  FaBell, 
  FaCheckCircle, 
  FaRegBell, 
  FaInfo, 
  FaTools, 
  FaClipboardCheck, 
  FaComments, 
  FaTasks, 
  FaEllipsisH, 
  FaExternalLinkAlt,
  FaFilter,
  FaSearch,
  FaArchive,
  FaTrash,
  FaClock,
  FaExclamationTriangle,
  FaGraduationCap,
  FaProjectDiagram,
  FaUserCheck
} from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const NotificationComponent = ({ inPage = false }) => {
  const { user } = useStore();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [expandedNotification, setExpandedNotification] = useState(null);
  const navigate = useNavigate();

  // Function to determine notification priority based on content
  const getNotificationPriority = (notification) => {
    const urgentKeywords = ['urgent', 'deadline', 'due today', 'overdue', 'critical', 'immediately'];
    const highKeywords = ['important', 'review', 'submit', 'complete', 'due soon'];
    
    const text = (notification.title + ' ' + notification.fullBody).toLowerCase();
    
    if (urgentKeywords.some(keyword => text.includes(keyword))) return 'urgent';
    if (highKeywords.some(keyword => text.includes(keyword))) return 'high';
    return 'normal';
  };

  // Function to determine where to navigate based on notification type
  const getNotificationRedirectUrl = (notification) => {
    // Extract any IDs from the notification body using regex
    const teamIdMatch = notification.fullBody.match(/teamId: ([A-Za-z0-9_]+)/);
    const projectIdMatch = notification.fullBody.match(/projectId: ([A-Za-z0-9_]+)/);
    const reviewIdMatch = notification.fullBody.match(/reviewId: ([A-Za-z0-9_]+)/);
    const taskIdMatch = notification.fullBody.match(/taskId: ([A-Za-z0-9_]+)/);
    
    const teamId = teamIdMatch ? teamIdMatch[1] : null;
    const projectId = projectIdMatch ? projectIdMatch[1] : null;
    const reviewId = reviewIdMatch ? reviewIdMatch[1] : null;
    const taskId = taskIdMatch ? taskIdMatch[1] : null;
    
    const isStudent = user?.role === 'student';
    const prefix = isStudent ? '/Student' : '/Faculty';
    
    // For faculty users, determine if they should go to Incharge or Guide routes
    const getFacultyRole = (notification) => {
      // Check if notification content indicates it's for a guide
      const isGuideRelated = 
        notification.fullBody.toLowerCase().includes('guide') || 
        notification.title.toLowerCase().includes('guide') ||
        notification.fullBody.toLowerCase().includes('guided') ||
        notification.fullBody.toLowerCase().includes('mentoring');
      
      // Check if notification content indicates it's for an incharge
      const isInchargeRelated = 
        notification.fullBody.toLowerCase().includes('incharge') || 
        notification.title.toLowerCase().includes('incharge') ||
        notification.fullBody.toLowerCase().includes('leading') ||
        notification.fullBody.toLowerCase().includes('project lead');
      
      // Default to Incharge if can't determine
      return isGuideRelated ? 'Guide' : 'Incharge';
    };
    
    // Get faculty role (Incharge or Guide)
    const facultyRole = !isStudent ? getFacultyRole(notification) : '';
    
    // Handle task notifications as a special case regardless of type
    if (notification.title.toLowerCase().includes('task') || 
        notification.fullBody.toLowerCase().includes('task') || 
        notification.type === 'task') {
      if (teamId) {
        return isStudent 
          ? `${prefix}/ActiveWorks/${teamId}?tab=tasks`
          : `${prefix}/ActiveWorks/${facultyRole}/${teamId}?tab=tasks`;
      }
      return isStudent 
        ? `${prefix}/ActiveWorks` 
        : `${prefix}/ActiveWorks/${facultyRole}`;
    }
    
    switch (notification.type) {
      case 'project':
        if (teamId) {
          return isStudent 
            ? `${prefix}/ActiveWorks/${teamId}`
            : `${prefix}/ActiveWorks/${facultyRole}/${teamId}`;
        }
        return isStudent 
          ? `${prefix}/ActiveWorks` 
          : `${prefix}/ActiveWorks/${facultyRole}`;
        
      case 'review':
        if (teamId) {
          return isStudent 
            ? `${prefix}/ActiveWorks/${teamId}?tab=reviews`
            : `${prefix}/ActiveWorks/${facultyRole}/${teamId}?tab=reviews`;
        }
        return isStudent 
          ? `${prefix}/ActiveWorks` 
          : `${prefix}/ActiveWorks/${facultyRole}`;
        
      case 'task':
        // This is a fallback, but the special case above should handle most task notifications
        if (teamId) {
          return isStudent 
            ? `${prefix}/ActiveWorks/${teamId}?tab=tasks`
            : `${prefix}/ActiveWorks/${facultyRole}/${teamId}?tab=tasks`;
        }
        return isStudent 
          ? `${prefix}/ActiveWorks` 
          : `${prefix}/ActiveWorks/${facultyRole}`;
        
      case 'forum':
        if (projectId) {
          return `${prefix}/ProjectForum/${projectId}`;
        }
        return `${prefix}/ProjectForum`;
        
      case 'activity':
        return `${prefix}/Dashboard`;
        
      default:
        return `${prefix}/Dashboard`;
    }
  };

  // Function to navigate to the relevant content
  const handleNotificationAction = (notification, e) => {
    if (e) e.stopPropagation();
    
    // Mark as read if not already
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
    
    // Close notification panel if in dropdown mode
    if (!inPage) {
      setShowNotifications(false);
    }
    
    // Navigate to the relevant page
    const redirectUrl = getNotificationRedirectUrl(notification);
    navigate(redirectUrl);
  };

  // Function to fetch notifications from database
  const fetchNotifications = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const userType = user.role === 'student' ? 'student' : 'faculty';
      const userId = user.role === 'student' ? user.studentID : user.facultyID;
      
      const response = await apiClient.get(
        `/api/notifications/user/${userType}/${userId}`,
        { 
          withCredentials: true,
          validateStatus: function (status) {
            return true; 
          }
        }
      );
      
      if (response.status === 200 && response.data.success) {
        const fetchedNotifications = response.data.notifications.map(notification => {
          // Extract first 80 characters of body text for preview
          const shortBody = notification.body.length > 80 
            ? notification.body.substring(0, 80) + '...' 
            : notification.body;
            
          // Create a simplified notification object
          const notificationObj = {
            id: notification._id,
            title: notification.title,
            body: shortBody,
            fullBody: notification.body, // Keep full body for expanded view
            time: formatTimeAgo(new Date(notification.createdAt)),
            date: new Date(notification.createdAt),
            isRead: notification.isRead[userId] || false,
            type: notification.type || 'general'
          };
          
          // Add priority based on content analysis
          notificationObj.priority = getNotificationPriority(notificationObj);
          
          return notificationObj;
        });
        
        const notificationsToShow = inPage ? 
          fetchedNotifications : 
          fetchedNotifications.slice(0, 5);
          
        setNotifications(notificationsToShow);
      } else {
        console.log('Could not fetch notifications or empty response');
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Format time to "X time ago" format
  const formatTimeAgo = (date) => {
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    
    return date.toLocaleDateString();
  };

  // Register for push notifications
  const registerForPushNotifications = async () => {
    if (!user || isRegistered) return;
    
    try {
      const success = await registerForNotifications();
      if (success) {
        setIsRegistered(true);
      }
    } catch (error) {
      console.error('Error registering for push notifications:', error);
    }
  };

  // Mark notification as read - with error handling
  const markAsRead = async (id) => {
    if (!user) return;
    
    try {
      const userId = user.role === 'student' ? user.studentID : user.facultyID;
      
      const response = await apiClient.put(
        `/api/notifications/${id}/read`,
        { userId },
        { 
          withCredentials: true,
          validateStatus: function (status) {
            return true; 
          }
        }
      );
      
      if (response.status === 200) {
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === id ? { ...notification, isRead: true } : notification
          )
        );
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all notifications as read - with error handling
  const markAllAsRead = async () => {
    if (!user || notifications.length === 0) return;
    
    try {
      const userId = user.role === 'student' ? user.studentID : user.facultyID;
      const unreadNotifications = notifications.filter(n => !n.isRead);
      
      if (unreadNotifications.length === 0) return;
      
      let anySucceeded = false;
      
      const results = await Promise.allSettled(
        unreadNotifications.map(notification => 
          apiClient.put(
            `/api/notifications/${notification.id}/read`,
            { userId },
            { 
              withCredentials: true,
              validateStatus: function (status) {
                return true;
              }
            }
          )
        )
      );
      
      results.forEach(result => {
        if (result.status === 'fulfilled' && result.value.status === 200) {
          anySucceeded = true;
        }
      });
      
      if (anySucceeded) {
        setNotifications(prev => 
          prev.map(notification => ({ ...notification, isRead: true }))
        );
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  const removeNotification = (id, e) => {
    if (e) e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const toggleNotificationsPanel = () => {
    if (!inPage) {
      setShowNotifications(prev => !prev);
    }
  };

  // Get the count of unread notifications
  const unreadCount = notifications.filter(notification => !notification.isRead).length;
  const urgentCount = notifications.filter(n => !n.isRead && n.priority === 'urgent').length;
  const highPriorityCount = notifications.filter(n => !n.isRead && n.priority === 'high').length;

  // Filter notifications based on active tab, search term, and priority filter
  const filteredNotifications = notifications.filter(notification => {
    const matchesTab = activeTab === 'all' || 
                      (activeTab === 'unread' && !notification.isRead) ||
                      (activeTab === 'priority' && (notification.priority === 'urgent' || notification.priority === 'high'));
    
    const matchesSearch = searchTerm === '' || 
                         notification.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         notification.fullBody.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesPriority = filterPriority === 'all' || notification.priority === filterPriority;
    
    return matchesTab && matchesSearch && matchesPriority;
  });

  // Get notification icon based on type with enhanced styling
  const getNotificationIcon = (type, priority) => {
    let IconComponent = FaBell;
    let bgColor = 'bg-gray-100';
    let textColor = 'text-gray-600';
    
    switch (type) {
      case 'project':
        IconComponent = FaProjectDiagram;
        bgColor = 'bg-blue-100';
        textColor = 'text-blue-600';
        break;
      case 'task':
        IconComponent = FaTasks;
        bgColor = 'bg-green-100';
        textColor = 'text-green-600';
        break;
      case 'review':
        IconComponent = FaUserCheck;
        bgColor = 'bg-purple-100';
        textColor = 'text-purple-600';
        break;
      case 'forum':
        IconComponent = FaComments;
        bgColor = 'bg-orange-100';
        textColor = 'text-orange-600';
        break;
      case 'activity':
        IconComponent = FaGraduationCap;
        bgColor = 'bg-indigo-100';
        textColor = 'text-indigo-600';
        break;
    }
    
    // Override colors for urgent notifications
    if (priority === 'urgent') {
      bgColor = 'bg-red-100';
      textColor = 'text-red-600';
    } else if (priority === 'high') {
      bgColor = 'bg-amber-100';
      textColor = 'text-amber-600';
    }
    
    return (
      <div className={`relative flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 rounded-full ${bgColor} ${textColor} font-semibold text-sm flex-shrink-0`}>
        <IconComponent className="w-4 h-4 lg:w-5 lg:h-5" />
        {priority === 'urgent' && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full flex items-center justify-center">
            <FaExclamationTriangle className="w-2 h-2 text-white" />
          </div>
        )}
      </div>
    );
  };

  // Get priority badge
  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'urgent':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 border border-red-200">
            <FaExclamationTriangle className="w-3 h-3 mr-1" />
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 border border-amber-200">
            <FaClock className="w-3 h-3 mr-1" />
            High
          </span>
        );
      default:
        return null;
    }
  };

  useEffect(() => {
    // Set up push notification listener
    setupNotificationListener((payload) => {
      const newNotification = {
        id: Date.now().toString(),
        title: payload.notification.title,
        body: payload.notification.body.length > 80 
          ? payload.notification.body.substring(0, 80) + '...' 
          : payload.notification.body,
        fullBody: payload.notification.body,
        time: 'Just now',
        date: new Date(),
        isRead: false,
        type: payload.data?.type || 'general',
        priority: 'normal'
      };
      
      // Analyze priority for new notification
      newNotification.priority = getNotificationPriority(newNotification);
      
      setNotifications(prev => [newNotification, ...prev]);
    });
    
    // Fetch notifications from database when user changes
    if (user) {    
      fetchNotifications(); 
      registerForPushNotifications();
      
      // Set up periodic refresh for notifications
      const refreshInterval = setInterval(() => {
        fetchNotifications();
      }, 10000); // Refresh every 10 seconds
      
      return () => clearInterval(refreshInterval);
    }
  }, [user]);

  // Group notifications by date for inPage view
  const groupNotificationsByDate = () => {
    const groups = {
      'Pinned': [],
      'Today': [],
      'Yesterday': [],
      'This Week': [],
      'Earlier': []
    };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const oneWeekAgo = new Date(today);
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    filteredNotifications.forEach(notification => {
      // Pin urgent notifications
      if (notification.priority === 'urgent' && !notification.isRead) {
        groups['Pinned'].push(notification);
        return;
      }
      
      const notifDate = new Date(notification.date);
      notifDate.setHours(0, 0, 0, 0);
      
      if (notifDate.getTime() === today.getTime()) {
        groups['Today'].push(notification);
      } else if (notifDate.getTime() === yesterday.getTime()) {
        groups['Yesterday'].push(notification);
      } else if (notifDate >= oneWeekAgo) {
        groups['This Week'].push(notification);
      } else {
        groups['Earlier'].push(notification);
      }
    });
    
    return groups;
  };

  // Enhanced notification item for dropdown
  const renderNotificationItem = (notification) => (
    <div 
      key={notification.id} 
      className={`group relative flex items-start gap-3 p-3 bg-white rounded-lg border transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer mb-2 ${
        notification.isRead 
          ? 'border-gray-200' 
          : notification.priority === 'urgent'
            ? 'border-l-4 border-l-red-500 bg-red-50'
            : notification.priority === 'high'
              ? 'border-l-4 border-l-amber-500 bg-amber-50'
              : 'border-l-4 border-l-blue-500 bg-blue-50'
      }`}
      onClick={() => !notification.isRead && markAsRead(notification.id)}
    >
      {getNotificationIcon(notification.type, notification.priority)}
      
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between mb-1">
          <h4 className="text-sm font-semibold text-gray-900 truncate pr-2">
            {notification.title}
          </h4>
          {getPriorityBadge(notification.priority)}
        </div>
        
        <p className="text-xs text-gray-600 mb-2 line-clamp-2 leading-relaxed">
          {notification.body}
        </p>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <FaClock className="w-3 h-3" />
            <span>{notification.time}</span>
          </div>
          
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => handleNotificationAction(notification, e)} 
              className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-full transition-colors"
              title="View details"
            >
              <FaExternalLinkAlt className="w-3 h-3" />
            </button>
            <button
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors"
              onClick={(e) => removeNotification(notification.id, e)}
              title="Remove notification"
            >
              <FaTrash className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Enhanced in-page notification item
  const renderInPageNotificationItem = (notification) => (
    <div 
      key={notification.id} 
      className={`group relative flex items-start gap-4 p-4 lg:p-6 bg-white rounded-xl border transition-all duration-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer mb-4 ${
        notification.isRead 
          ? 'border-gray-200' 
          : notification.priority === 'urgent'
            ? 'border-l-4 border-l-red-500 bg-gradient-to-r from-red-50 to-white shadow-md'
            : notification.priority === 'high'
              ? 'border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-50 to-white shadow-md'
              : 'border-l-4 border-l-blue-500 bg-gradient-to-r from-blue-50 to-white shadow-md'
      }`}
      onClick={() => setExpandedNotification(expandedNotification === notification.id ? null : notification.id)}
    >
      {getNotificationIcon(notification.type, notification.priority)}
      
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between mb-2">
          <h3 className="text-base lg:text-lg font-semibold text-gray-900 pr-4">
            {notification.title}
          </h3>
          <div className="flex items-center gap-2">
            {getPriorityBadge(notification.priority)}
            {!notification.isRead && (
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
            )}
          </div>
        </div>
        
        <p className={`text-sm lg:text-base text-gray-600 mb-3 leading-relaxed ${
          expandedNotification === notification.id ? '' : 'line-clamp-2'
        }`}>
          {expandedNotification === notification.id ? notification.fullBody : notification.body}
        </p>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <FaClock className="w-3 h-3" />
              <span>{notification.time}</span>
            </div>
            <div className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${
                notification.type === 'project' ? 'bg-blue-500' :
                notification.type === 'task' ? 'bg-green-500' :
                notification.type === 'review' ? 'bg-purple-500' :
                notification.type === 'forum' ? 'bg-orange-500' :
                'bg-gray-500'
              }`}></div>
              <span className="capitalize">{notification.type}</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setExpandedNotification(expandedNotification === notification.id ? null : notification.id);
              }}
              className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
            >
              {expandedNotification === notification.id ? 'Show less' : 'Show more'}
            </button>
            
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => handleNotificationAction(notification, e)} 
                className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                title="View details"
              >
                <FaExternalLinkAlt className="w-4 h-4" />
              </button>
              {!notification.isRead && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    markAsRead(notification.id);
                  }}
                  className="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-colors"
                  title="Mark as read"
                >
                  <FaCheckCircle className="w-4 h-4" />
                </button>
              )}
              <button
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-100 rounded-lg transition-colors"
                onClick={(e) => removeNotification(notification.id, e)}
                title="Remove notification"
              >
                <FaTrash className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // For in-page display
  if (inPage) {
    const notificationGroups = groupNotificationsByDate();
    
    if (notifications.length === 0 && !loading) {
      return (
        <div className="w-full p-4 lg:p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
          <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-2xl lg:text-3xl font-bold mb-2">Notifications</h1>
                  <p className="text-blue-100">Stay updated with your latest activities</p>
                </div>
                <FaBell className="text-4xl lg:text-5xl opacity-20" />
              </div>
            </div>
            
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                <FaRegBell className="text-3xl text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">All caught up!</h3>
              <p className="text-gray-600 max-w-md">No new notifications at the moment. We'll notify you when something important happens.</p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-full p-4 lg:p-6 bg-gradient-to-br from-gray-50 to-gray-100 min-h-screen">
        <div className="w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden">
          {/* Enhanced Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-8 text-white">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold mb-2">Notifications</h1>
                <div className="flex items-center gap-4 text-sm text-blue-100">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-red-400 rounded-full"></div>
                    {urgentCount} Urgent
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-amber-400 rounded-full"></div>
                    {highPriorityCount} High Priority
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                    {unreadCount} Unread
                  </span>
                </div>
              </div>
              
              {unreadCount > 0 && (
                <button 
                  onClick={markAllAsRead}
                  className="self-start lg:self-center px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors text-sm font-medium"
                >
                  <FaCheckCircle className="w-4 h-4 mr-2 inline" />
                  Mark all as read
                </button>
              )}
            </div>
          </div>
          
          {/* Enhanced Filters */}
          <div className="border-b border-gray-200 bg-white">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 px-6 py-4">
              {/* Tabs */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <button 
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                    activeTab === 'all' 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  onClick={() => setActiveTab('all')}
                >
                  All ({notifications.length})
                </button>
                <button 
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                    activeTab === 'unread' 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  onClick={() => setActiveTab('unread')}
                >
                  Unread ({unreadCount})
                </button>
                <button 
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                    activeTab === 'priority' 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-600 hover:text-gray-800'
                  }`}
                  onClick={() => setActiveTab('priority')}
                >
                  Priority ({urgentCount + highPriorityCount})
                </button>
              </div>
              
              {/* Search and Filter */}
              <div className="flex gap-3">
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search notifications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm w-64"
                  />
                </div>
                
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Priorities</option>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                </select>
              </div>
            </div>
          </div>
          
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
              <p className="text-gray-600">Loading notifications...</p>
            </div>
          ) : (
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              {Object.entries(notificationGroups).map(([group, groupNotifications]) => {
                if (groupNotifications.length === 0) return null;
                
                return (
                  <div key={group} className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">
                        {group}
                      </h3>
                      {group === 'Pinned' && (
                        <div className="flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                          <FaExclamationTriangle className="w-3 h-3" />
                          Requires Attention
                        </div>
                      )}
                      <div className="flex-1 h-px bg-gray-200"></div>
                      <span className="text-xs text-gray-500 font-medium">
                        {groupNotifications.length}
                      </span>
                    </div>
                    {groupNotifications.map((notification) => renderInPageNotificationItem(notification))}
                  </div>
                );
              })}
              
              {filteredNotifications.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <FaSearch className="text-4xl text-gray-300 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">No notifications found</h3>
                  <p className="text-gray-600">Try adjusting your search or filter criteria.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Enhanced dropdown notification display
  return (
    <div className="relative inline-block">
      <div 
        className="relative p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer text-white" 
        onClick={toggleNotificationsPanel}
      >
        <FaBell className="text-xl" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex items-center justify-center min-w-[20px] h-5 bg-red-500 text-white text-xs font-bold rounded-full shadow-lg animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
        {urgentCount > 0 && (
          <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-600 rounded-full animate-ping"></div>
        )}
      </div>

      {showNotifications && (
        <div className="absolute right-0 mt-3 w-80 lg:w-96 bg-white rounded-xl shadow-2xl z-[1000] overflow-hidden border border-gray-200">
          {/* Enhanced Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-3 text-white">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">Notifications</h2>
              <div className="flex items-center gap-2">
                {urgentCount > 0 && (
                  <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                    {urgentCount} urgent
                  </span>
                )}
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllAsRead} 
                    className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                    title="Mark all as read"
                  >
                    <FaCheckCircle className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Enhanced Tabs */}
          <div className="flex bg-gray-50 border-b border-gray-200">
            <button 
              className={`flex-1 py-3 px-4 text-sm font-medium transition-all ${
                activeTab === 'all' 
                  ? 'text-blue-600 bg-white border-b-2 border-blue-600' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
              onClick={() => setActiveTab('all')}
            >
              All
            </button>
            <button 
              className={`flex-1 py-3 px-4 text-sm font-medium transition-all relative ${
                activeTab === 'unread' 
                  ? 'text-blue-600 bg-white border-b-2 border-blue-600' 
                  : 'text-gray-600 hover:text-gray-800 hover:bg-gray-100'
              }`}
              onClick={() => setActiveTab('unread')}
            >
              Unread
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin mb-3"></div>
              <p className="text-sm text-gray-600">Loading...</p>
            </div>
          ) : filteredNotifications.length > 0 ? (
            <>
              <div className="p-3 max-h-80 overflow-y-auto">
                {filteredNotifications.map((notification) => renderNotificationItem(notification))}
              </div>
              <div className="py-3 px-4 border-t border-gray-100 bg-gray-50 text-center">
                <a 
                  href={user?.role === 'student' ? '/student/notifications' : '/faculty/Notifications'} 
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors"
                >
                  View all notifications →
                </a>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <FaRegBell className="text-2xl text-gray-400" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-1">All caught up!</h3>
              <p className="text-sm text-gray-600">No new notifications</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationComponent;