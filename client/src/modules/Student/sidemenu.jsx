import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FaChevronRight,
  FaHome,
  FaArchive,
  FaForumbee,
  FaBriefcase,
  FaGraduationCap,
  FaBell
} from "react-icons/fa";

const Sidemenu = ({ isMobileMenuOpen, setIsMobileMenuOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isHovered, setIsHovered] = useState(false);

  const menuItems = [
    { text: "Dashboard", icon: <FaHome size={20} />, path: "/Student/Dashboard" },
    { text: "Active Works", icon: <FaBriefcase size={20} />, path: "/Student/ActiveWorks" },
    { text: "Archived", icon: <FaArchive size={20} />, path: "/Student/ArchivedProjects" },
    { text: "Campus Projects", icon: <FaGraduationCap size={20} />, path: "/Student/CampusProjects" },
    { text: "Project Forum", icon: <FaForumbee size={20} />, path: "/Student/ProjectForum" },
  ];

  const notificationsItem = { 
    text: "Notifications", 
    icon: <FaBell size={20} />, 
    path: "/Student/Notifications" 
  };

  const handleClick = (item) => {
    navigate(item.path);
    setIsMobileMenuOpen(false);
  };

  // ---------------- Mobile Menu ----------------
  const MobileMenu = () => (
    <div 
      className={`fixed inset-0 bg-black bg-opacity-50 z-50 transition-opacity duration-300 md:hidden
        ${isMobileMenuOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"}`}
      onClick={() => setIsMobileMenuOpen(false)}
    >
      <div 
        className={`fixed top-0 left-0 h-full w-full bg-[#82001A] transform transition-transform duration-300 ease-in-out flex flex-col
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#82001A] p-4 pt-12 pb-6 border-b border-[#9b1a31]">
          <h2 className="text-xl font-bold text-white text-center">Menu</h2>
        </div>

        <div className="flex-grow overflow-y-auto">
          {menuItems.map((item) => (
            <div 
              key={item.path} 
              className={`flex flex-col ${location.pathname === item.path ? "bg-[#9b1a31]" : ""}`}
              onClick={() => handleClick(item)}
            >
              <div className="flex items-center justify-between py-4 hover:bg-[#9b1a31] cursor-pointer transition-colors duration-200">
                <div className="flex items-center gap-4 pl-4">
                  <span className={`text-white ${location.pathname === item.path ? "text-yellow-400" : ""}`}>
                    {item.icon}
                  </span>
                  <span className={`font-medium text-lg tracking-wide text-white ${location.pathname === item.path ? "text-yellow-400" : ""}`}>
                    {item.text}
                  </span>
                </div>
                <FaChevronRight 
                  size={14} 
                  className={`mr-4 ${location.pathname === item.path ? "text-yellow-400" : "text-white"}`}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-auto border-t border-[#9b1a31]">
          <div 
            className="flex items-center justify-between py-4 px-4 pb-6 bg-[#82001A] hover:bg-[#9b1a31] cursor-pointer transition-colors duration-200"
            onClick={() => handleClick(notificationsItem)}
          >
            <div className="flex items-center gap-4">
              <span className="text-white">{notificationsItem.icon}</span>
              <span className="font-medium text-lg tracking-wide text-white">{notificationsItem.text}</span>
            </div>
            <FaChevronRight size={14} className="mr-4 text-yellow-400" />
          </div>
        </div>
      </div>
    </div>
  );

  // ---------------- Desktop Menu ----------------
  const DesktopMenu = () => (
    <div 
      className="hidden md:flex flex-col text-white fixed left-0 top-16 bottom-0 z-40 bg-[#82001A] shadow-xl overflow-hidden"
      style={{
        width: isHovered ? "16rem" : "4rem",
        transition: isHovered 
          ? "width 0.4s cubic-bezier(0.4, 0, 0.2, 1)" // ease-in for expanding
          : "width 0.3s cubic-bezier(0.4, 0, 0.6, 1)", // ease-out for collapsing
        willChange: "width"
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex flex-col pt-12 flex-grow">
        {menuItems.map((item) => (
          <div 
            key={item.path} 
            className={`border-b border-[#9b1a31] ${location.pathname === item.path ? "bg-[#9b1a31]" : ""}`}
            onClick={() => handleClick(item)}
          >
            <div className="flex items-center py-4 px-4 hover:bg-[#9b1a31] cursor-pointer relative transition-colors duration-200">
              <div className="flex-shrink-0 w-8 flex justify-center">
                <span className={`${location.pathname === item.path ? "text-yellow-400" : "text-white"} transition-colors duration-200`}>
                  {item.icon}
                </span>
              </div>  
              <div 
                className="ml-4 whitespace-nowrap overflow-hidden text-white font-medium text-sm tracking-wide flex-1"
                style={{
                  opacity: isHovered ? 1 : 0,
                  transform: isHovered ? "translateX(0)" : "translateX(-8px)",
                  transition: isHovered 
                    ? "opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.15s, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.15s" // ease-in with delay
                    : "opacity 0.2s cubic-bezier(0.4, 0, 0.6, 1), transform 0.2s cubic-bezier(0.4, 0, 0.6, 1)" // ease-out immediate
                }}
              >
                <span className={location.pathname === item.path ? "text-yellow-400" : "text-white"}>
                  {item.text}
                </span>
              </div>
              <div 
                className="flex-shrink-0 mr-2"
                style={{
                  opacity: isHovered ? 1 : 0,
                  transform: isHovered ? "translateX(0)" : "translateX(8px)",
                  transition: isHovered 
                    ? "opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.2s, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.2s" // ease-in with delay
                    : "opacity 0.2s cubic-bezier(0.4, 0, 0.6, 1), transform 0.2s cubic-bezier(0.4, 0, 0.6, 1)" // ease-out immediate
                }}
              >
                <FaChevronRight 
                  size={12} 
                  className={location.pathname === item.path ? "text-yellow-400" : "text-white"}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto border-t border-[#9b1a31]">
        <div 
          className="flex items-center py-4 px-4 hover:bg-[#9b1a31] cursor-pointer relative transition-colors duration-200"
          onClick={() => handleClick(notificationsItem)}
        >
          <div className="flex-shrink-0 w-8 flex justify-center">
            <span className="text-white">{notificationsItem.icon}</span>
          </div>
          <div 
            className="ml-4 whitespace-nowrap overflow-hidden text-white font-medium text-sm tracking-wide flex-1"
            style={{
              opacity: isHovered ? 1 : 0,
              transform: isHovered ? "translateX(0)" : "translateX(-8px)",
              transition: isHovered 
                ? "opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.15s, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.15s" // ease-in with delay
                : "opacity 0.2s cubic-bezier(0.4, 0, 0.6, 1), transform 0.2s cubic-bezier(0.4, 0, 0.6, 1)" // ease-out immediate
            }}
          >
            {notificationsItem.text}
          </div>
          <div 
            className="flex-shrink-0 mr-2"
            style={{
              opacity: isHovered ? 1 : 0,
              transform: isHovered ? "translateX(0)" : "translateX(8px)",
              transition: isHovered 
                ? "opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.2s, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1) 0.2s" // ease-in with delay
                : "opacity 0.2s cubic-bezier(0.4, 0, 0.6, 1), transform 0.2s cubic-bezier(0.4, 0, 0.6, 1)" // ease-out immediate
            }}
          >
            <FaChevronRight 
              size={12} 
              className="text-yellow-400"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <MobileMenu />
      <DesktopMenu />
    </>
  );
};

export default Sidemenu;
