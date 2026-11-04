// ==============================================================================
// EAZYWORLD CLIENT-SIDE URL ROUTER
// ==============================================================================

// URL Route to Module metadata definition
// Dashboard page is at /dashboard, and all other modules have clean direct endpoints
export const ROUTE_CONFIG = {
  "/login": { menu: "Login", title: "Sign In", section: null },
  "/dashboard": { menu: "Dashboard", title: "Dashboard Overview", section: null },
  "/user-management": { menu: "User Management", title: "User Management", section: null },

  // Master Entry Section
  "/training-title": { menu: "Training Title", title: "Training Title", section: "master" },
  "/batch-no": { menu: "Batch No", title: "Batch No", section: "master" },
  "/organization-details": { menu: "Organization Details", title: "Organization Details", section: "master" },
  "/company-info": { menu: "Company Info", title: "Company Info", section: "master" },
  "/trainers-name": { menu: "Trainers Name", title: "Trainers Name", section: "master" },
  "/work-location": { menu: "Work Location", title: "Work Location", section: "master" },
  "/project-name": { menu: "Project Name", title: "Project Name", section: "master" },
  "/driving-license": { menu: "Driving License", title: "Driving License", section: "master" },

  // Registration Section
  "/registration-list": { menu: "Registration List", title: "Candidate Registration", section: "registration" },
  "/equipments": { menu: "Equipments", title: "Equipments", section: "registration" },
  "/checklist": { menu: "Checklist", title: "Checklist Master", section: "registration" },
  "/tpi-inspection": { menu: "TPI Inspection", title: "TPI Safety Inspections", section: "registration" },

  // Evaluation Section
  "/participant-feedback": { menu: "Participant Feedback", title: "Participant Feedback", section: "evaluation" },
  "/personal-evaluations": { menu: "Personal Evaluations", title: "Personal Interaction Evaluation", section: "evaluation" },
  "/evaluation-form": { menu: "Evaluation Form", title: "Practical Evaluation Form", section: "evaluation" },
  "/view-evaluation": { menu: "View Evaluation", title: "View Evaluations", section: "evaluation" },

  // Documents Section
  "/certificate-print": { menu: "Certificate Print", title: "Certificate Print", section: "documents" },
  "/renewal": { menu: "Renewal", title: "Asset & Personnel Renewal", section: "documents" },
  "/attendance-sheet": { menu: "Attendance Sheet", title: "Training Attendance Sheet", section: "documents" },

  // Reports Section
  "/batch-report": { menu: "Batch Report", title: "Batch Performance Report", section: "reports" },
  "/overall-report": { menu: "Overall Report", title: "Overall Summary Report", section: "reports" },
  "/monthly-report": { menu: "Monthly Report", title: "Monthly Analytics Report", section: "reports" },
  "/consolidated-report": { menu: "Consolidated Report", title: "Consolidated Audit Report", section: "reports" },
};

// Map menu name back to URL route
export const MENU_TO_ROUTE = Object.entries(ROUTE_CONFIG).reduce((acc, [route, meta]) => {
  if (meta.menu) acc[meta.menu] = route;
  return acc;
}, {});

// Helper function to navigate between URLs and dispatch popstate event
export const navigate = (toPath) => {
  if (window.location.pathname !== toPath) {
    window.history.pushState({}, "", toPath);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
};

// Helper function to resolve current window pathname to route config
export const resolveCurrentRoute = (pathname) => {
  const cleanPath = (pathname || window.location.pathname || "/").toLowerCase().trim();
  const normalized = cleanPath.endsWith("/") && cleanPath.length > 1 ? cleanPath.slice(0, -1) : cleanPath;
  
  // Exact match
  if (ROUTE_CONFIG[normalized]) {
    return { ...ROUTE_CONFIG[normalized], path: normalized };
  }

  // Graceful fallback for legacy /dashboard/<endpoint> URLs -> maps to /<endpoint>
  if (normalized.startsWith("/dashboard/")) {
    const stripped = normalized.replace("/dashboard", "");
    if (ROUTE_CONFIG[stripped]) {
      return { ...ROUTE_CONFIG[stripped], path: stripped };
    }
  }

  // Base /dashboard
  if (normalized === "/dashboard") {
    return { ...ROUTE_CONFIG["/dashboard"], path: "/dashboard" };
  }

  return null;
};
