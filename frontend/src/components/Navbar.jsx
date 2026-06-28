import React, { useState, useRef, useEffect } from 'react';
import { navbarStyles } from '../assets/dummyStyles';
import logo from '../assets/logo.png';
import { ChevronDown, User, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Navbar = ({ user: propUser, onLogout }) => {
  const navigate = useNavigate();
  const menuRef = useRef();
  const [menuOpen, setMenuOpen] = useState(false);

  const user = propUser || { name: "User", email: "user@financetracker.com" };

  const toggleMenu = () => setMenuOpen((prev) => !prev);

  const handleLogout = () => {
    setMenuOpen(false);
    onLogout && onLogout();
    navigate("/login");
  };

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className={navbarStyles.header}>
      <div className={navbarStyles.container}>
        {/* Logo */}
        <div onClick={() => navigate("/")} className={navbarStyles.logoContainer}>
          <img
            src={logo}
            alt="logo"
            style={{ width: '50px', height: '50px', objectFit: 'contain' }}
          />
          <span className={navbarStyles.logoText}>Finance Tracker</span>
        </div>

        {/* User menu */}
        <div className={navbarStyles.userContainer} ref={menuRef}>
          <button onClick={toggleMenu} className={navbarStyles.userButton}>
            <div className="relative">
              <div className={navbarStyles.userAvatar}>
                {user?.name?.[0]?.toUpperCase() || "U"}
              </div>
              <div className={navbarStyles.statusIndicator}></div>
            </div>
            <div className={navbarStyles.userTextContainer}>
              <p className={navbarStyles.userName}>{user?.name || "User"}</p>
              <p className={navbarStyles.userEmail}>{user?.email || "user@financetracker.com"}</p>
            </div>
            <ChevronDown className={navbarStyles.chevronIcon(menuOpen)}/>
          </button>

          {/* Dropdown */}
          {menuOpen && (
            <div className={navbarStyles.dropdownMenu}>
              <div className={navbarStyles.dropdownHeader}>
                <div className="flex items-center gap-3">
                  <div className={navbarStyles.dropdownAvatar}>
                    {user?.name?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div>
                    <div className={navbarStyles.dropdownName}>{user?.name || "User"}</div>
                    <div className={navbarStyles.dropdownEmail}>{user?.email}</div>
                  </div>
                </div>
              </div>

              <div className={navbarStyles.menuItemContainer}>
                <button
                  onClick={() => { setMenuOpen(false); navigate("/profile"); }}
                  className={navbarStyles.menuItem}
                >
                  <User className="w-4 h-4"/>
                  <span>My Profile</span>
                </button>
              </div>

              <div className={navbarStyles.menuItemBorder}>
                <button
                  onClick={handleLogout}
                  className={navbarStyles.logoutButton}
                >
                  <LogOut className="w-4 h-4"/>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;