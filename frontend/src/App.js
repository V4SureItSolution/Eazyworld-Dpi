import React, { useState, useEffect } from "react";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import { navigate, ROUTE_CONFIG } from "./router";

function App() {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem("eazyworld_user");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return sessionStorage.getItem("eazyworld_is_logged_in") === "true" && !!sessionStorage.getItem("eazyworld_user");
  });

  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  // Sync state with browser URL navigation (Back / Forward buttons, pushState)
  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  // Route protection and URL redirection guard
  useEffect(() => {
    const cleanPath = window.location.pathname.toLowerCase();

    if (!isLoggedIn) {
      // If not logged in, enforce /login in browser address bar
      if (cleanPath !== "/login") {
        navigate("/login");
      }
    } else {
      // If logged in, prevent staying on / or /login
      if (cleanPath === "/" || cleanPath === "/login") {
        navigate("/dashboard");
      } else if (cleanPath.startsWith("/dashboard/")) {
        // Normalize legacy /dashboard/<endpoint> to /<endpoint>
        const stripped = cleanPath.replace("/dashboard", "");
        if (ROUTE_CONFIG[stripped]) {
          navigate(stripped);
        }
      }
    }
  }, [isLoggedIn, currentPath]);

  // Maintain static application title across all pages
  useEffect(() => {
    document.title = "Eazyworld-TPI";
  }, []);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    setIsLoggedIn(true);
    if (userData) {
      sessionStorage.setItem("eazyworld_user", JSON.stringify(userData));
      sessionStorage.setItem("eazyworld_is_logged_in", "true");
    }
    navigate("/dashboard");
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
    localStorage.removeItem("eazyworld_is_logged_in");
    localStorage.removeItem("eazyworld_user");
    sessionStorage.clear();
    navigate("/login");
  };

  return (
    <div className="App">
      {isLoggedIn && user ? (
        <Dashboard 
          user={user} 
          onLogout={handleLogout} 
          currentPath={currentPath}
        />
      ) : (
        <Login onLoginSuccess={handleLoginSuccess} />
      )}
    </div>
  );
}

export default App;
