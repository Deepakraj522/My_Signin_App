module.exports = [
"[externals]/fs [external] (fs, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("fs", () => require("fs"));

module.exports = mod;
}),
"[externals]/stream [external] (stream, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("stream", () => require("stream"));

module.exports = mod;
}),
"[externals]/zlib [external] (zlib, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("zlib", () => require("zlib"));

module.exports = mod;
}),
"[externals]/react-dom [external] (react-dom, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("react-dom", () => require("react-dom"));

module.exports = mod;
}),
"[project]/src/styles/Profile.module.css [ssr] (css module)", ((__turbopack_context__) => {

__turbopack_context__.v({
  "button": "Profile-module__2c4ImG__button",
  "card": "Profile-module__2c4ImG__card",
  "cardTitle": "Profile-module__2c4ImG__cardTitle",
  "container": "Profile-module__2c4ImG__container",
  "content": "Profile-module__2c4ImG__content",
  "error": "Profile-module__2c4ImG__error",
  "errorMessage": "Profile-module__2c4ImG__errorMessage",
  "form": "Profile-module__2c4ImG__form",
  "grid": "Profile-module__2c4ImG__grid",
  "homeButton": "Profile-module__2c4ImG__homeButton",
  "infoItem": "Profile-module__2c4ImG__infoItem",
  "infoLabel": "Profile-module__2c4ImG__infoLabel",
  "infoValue": "Profile-module__2c4ImG__infoValue",
  "input": "Profile-module__2c4ImG__input",
  "inputGroup": "Profile-module__2c4ImG__inputGroup",
  "label": "Profile-module__2c4ImG__label",
  "loadingContainer": "Profile-module__2c4ImG__loadingContainer",
  "logo": "Profile-module__2c4ImG__logo",
  "logoutButton": "Profile-module__2c4ImG__logoutButton",
  "main": "Profile-module__2c4ImG__main",
  "menuItem": "Profile-module__2c4ImG__menuItem",
  "menuItemActive": "Profile-module__2c4ImG__menuItemActive",
  "navRight": "Profile-module__2c4ImG__navRight",
  "navbar": "Profile-module__2c4ImG__navbar",
  "pageTitle": "Profile-module__2c4ImG__pageTitle",
  "sidebar": "Profile-module__2c4ImG__sidebar",
  "successMessage": "Profile-module__2c4ImG__successMessage",
  "welcomeText": "Profile-module__2c4ImG__welcomeText",
});
}),
"[project]/src/utils/api.ts [ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

// Domain configuration (separate domains like google.com and youtube.com)
// Use environment variables for production, fallback to local dev URLs
__turbopack_context__.s([
    "API_URL",
    ()=>API_URL,
    "DEEPAK1_URL",
    ()=>DEEPAK1_URL,
    "DEEPAK2_URL",
    ()=>DEEPAK2_URL,
    "getApiBaseUrl",
    ()=>getApiBaseUrl,
    "getCurrentDomain",
    ()=>getCurrentDomain,
    "getDeepak1Url",
    ()=>getDeepak1Url,
    "getDeepak2Url",
    ()=>getDeepak2Url,
    "isDeepak1",
    ()=>isDeepak1,
    "isDeepak2",
    ()=>isDeepak2
]);
const DEEPAK1_URL = ("TURBOPACK compile-time value", "http://deepak-1.com:3000") || 'http://deepak-1.com:3000';
const DEEPAK2_URL = ("TURBOPACK compile-time value", "http://deepak-2.com:3001") || 'http://deepak-2.com:3001';
const API_URL = ("TURBOPACK compile-time value", "http://deepak-1.com:5000") || 'http://deepak-1.com:5000';
// Extract hostname from URL for dynamic domain matching
function getHostnameFromUrl(url) {
    try {
        return new URL(url).hostname;
    } catch  {
        return '';
    }
}
function getApiBaseUrl() {
    return API_URL;
}
function getCurrentDomain() {
    if ("TURBOPACK compile-time truthy", 1) return getHostnameFromUrl(DEEPAK1_URL);
    //TURBOPACK unreachable
    ;
}
function isDeepak1() {
    const currentDomain = getCurrentDomain();
    const deepak1Domain = getHostnameFromUrl(DEEPAK1_URL);
    return currentDomain === deepak1Domain;
}
function isDeepak2() {
    const currentDomain = getCurrentDomain();
    const deepak2Domain = getHostnameFromUrl(DEEPAK2_URL);
    return currentDomain === deepak2Domain;
}
function getDeepak1Url(path = '') {
    return `${DEEPAK1_URL}${path}`;
}
function getDeepak2Url(path = '') {
    return `${DEEPAK2_URL}${path}`;
}
}),
"[project]/src/pages/profile.tsx [ssr] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "default",
    ()=>Profile
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/react/jsx-dev-runtime [external] (react/jsx-dev-runtime, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$head$2e$js__$5b$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/head.js [ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$router$2e$js__$5b$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/router.js [ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/react [external] (react, cjs)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$react$2d$hook$2d$form__$5b$external$5d$__$28$react$2d$hook$2d$form$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$react$2d$hook$2d$form$29$__ = __turbopack_context__.i("[externals]/react-hook-form [external] (react-hook-form, esm_import, [project]/node_modules/react-hook-form)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__ = __turbopack_context__.i("[externals]/axios [external] (axios, esm_import, [project]/node_modules/axios)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__ = __turbopack_context__.i("[project]/src/styles/Profile.module.css [ssr] (css module)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/api.ts [ssr] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$externals$5d2f$react$2d$hook$2d$form__$5b$external$5d$__$28$react$2d$hook$2d$form$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$react$2d$hook$2d$form$29$__,
    __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__
]);
[__TURBOPACK__imported__module__$5b$externals$5d2f$react$2d$hook$2d$form__$5b$external$5d$__$28$react$2d$hook$2d$form$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$react$2d$hook$2d$form$29$__, __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
;
__TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].defaults.withCredentials = true;
function Profile() {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$router$2e$js__$5b$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [user, setUser] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])(null);
    const [message, setMessage] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])("");
    const [isError, setIsError] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])(false);
    const [isLoading, setIsLoading] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])(false);
    const [activeSection, setActiveSection] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])("username");
    const [isCheckingAuth, setIsCheckingAuth] = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useState"])(true);
    const usernameForm = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2d$hook$2d$form__$5b$external$5d$__$28$react$2d$hook$2d$form$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$react$2d$hook$2d$form$29$__["useForm"])();
    const passwordForm = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2d$hook$2d$form__$5b$external$5d$__$28$react$2d$hook$2d$form$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$react$2d$hook$2d$form$29$__["useForm"])();
    // Read ssoToken BEFORE cleaning URL, then run auth
    (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useEffect"])(()=>{
        // Read token first
        const params = new URLSearchParams(window.location.search);
        const token = params.get('ssoToken');
        // Clean URL immediately using Next.js router (remove ssoToken from address bar)
        if (token) {
            router.replace('/profile', undefined, {
                shallow: true
            });
        }
        // Now run auth with the token we saved
        initAuth(token);
    }, []);
    // Single Log-Out: Periodic session check to detect logout from other domains
    // NOTE: Only works on deepak-1 (same domain as API) because sameSite:lax cookies
    // are not sent from deepak-2 (cross-site). deepak-2 relies on SSO redirect flow.
    (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react__$5b$external$5d$__$28$react$2c$__cjs$29$__["useEffect"])(()=>{
        // Only run on deepak-1 (where cookies work with the API)
        // Don't start polling until initial auth is complete AND user is loaded
        if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["isDeepak1"])() || isCheckingAuth || !user) return;
        const SESSION_CHECK_INTERVAL = 5000; // Check every 5 seconds
        const checkSession = async ()=>{
            try {
                const response = await __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].get(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getApiBaseUrl"])()}/api/sso/check`);
                console.log('SLO check:', response.data); // Debug log
                if (!response.data.authenticated) {
                    // Session was invalidated (logged out from another domain)
                    console.log('Session invalidated - logging out');
                    localStorage.removeItem("username");
                    sessionStorage.removeItem('sso_attempted');
                    sessionStorage.removeItem('sso_processing');
                    sessionStorage.removeItem('sso_attempts');
                    // Redirect to current domain's login page (root)
                    window.location.href = '/';
                }
            } catch (error) {
                console.log('SLO check error:', error);
            // Network error - don't logout, just skip this check
            }
        };
        const intervalId = setInterval(checkSession, SESSION_CHECK_INTERVAL);
        // Cleanup on unmount
        return ()=>clearInterval(intervalId);
    }, [
        isCheckingAuth,
        user
    ]);
    const initAuth = async (ssoToken)=>{
        // Process SSO token if provided
        if (ssoToken) {
            // Mark that we're processing SSO
            sessionStorage.setItem('sso_processing', 'true');
            // Validate SSO token and get user data directly
            try {
                const response = await __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].get(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getApiBaseUrl"])()}/api/sso/validate?ssoToken=${encodeURIComponent(ssoToken)}`);
                if (response.data.success && response.data.user) {
                    // SSO successful - clear all flags
                    sessionStorage.removeItem('sso_attempted');
                    sessionStorage.removeItem('sso_processing');
                    sessionStorage.removeItem('sso_attempts');
                    // Use user data from SSO validation (no additional API call needed)
                    setUser(response.data.user);
                    localStorage.setItem("username", response.data.user.username);
                    // Store session token for cross-site logout
                    if (response.data.sessionToken) {
                        localStorage.setItem("sessionToken", response.data.sessionToken);
                    }
                    setIsCheckingAuth(false);
                    return;
                }
            } catch (error) {
                console.error('SSO validation failed:', error);
                // Mark that SSO was attempted and failed
                sessionStorage.setItem('sso_attempted', 'true');
                sessionStorage.removeItem('sso_processing');
            }
        }
        // Try to fetch profile (for same-domain requests where cookie works)
        await fetchProfile();
        setIsCheckingAuth(false);
    };
    const redirectToLogin = ()=>{
        // Track SSO attempts to prevent infinite loops
        const attempts = parseInt(sessionStorage.getItem('sso_attempts') || '0', 10);
        if (attempts >= 2) {
            // Too many attempts, stop and show login page without returnUrl
            sessionStorage.removeItem('sso_attempts');
            sessionStorage.removeItem('sso_attempted');
            sessionStorage.removeItem('sso_processing');
            // Redirect to deepak-1 login page (user needs to login fresh)
            window.location.href = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getDeepak1Url"])('/');
            return;
        }
        // Increment attempt counter
        sessionStorage.setItem('sso_attempts', String(attempts + 1));
        localStorage.removeItem("username");
        // Redirect to login with returnUrl so user comes back after authentication
        const cleanUrl = `${window.location.origin}/profile`;
        const returnUrl = encodeURIComponent(cleanUrl);
        window.location.href = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getDeepak1Url"])(`/?returnUrl=${returnUrl}`);
    };
    const fetchProfile = async ()=>{
        try {
            const response = await __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].get(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getApiBaseUrl"])()}/api/profile`);
            setUser(response.data.user);
            localStorage.setItem("username", response.data.user.username);
            // Store sessionToken for cross-site requests (Google OAuth users need this)
            if (response.data.sessionToken) {
                localStorage.setItem("sessionToken", response.data.sessionToken);
            }
            // Clear all SSO flags on success
            sessionStorage.removeItem('sso_attempted');
            sessionStorage.removeItem('sso_processing');
            sessionStorage.removeItem('sso_attempts');
        } catch  {
            // Not authenticated - redirect to login
            redirectToLogin();
        }
    };
    const handleUsernameUpdate = async (data)=>{
        if (!user) return;
        setIsLoading(true);
        setMessage("");
        try {
            // Include sessionToken in body for cross-site requests (cookie won't be sent due to sameSite:lax)
            const sessionToken = localStorage.getItem("sessionToken");
            const response = await __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].put(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getApiBaseUrl"])()}/api/profile/username`, {
                newUsername: data.newUsername,
                sessionToken
            });
            if (response.data.success) {
                localStorage.setItem("username", data.newUsername);
                setUser({
                    ...user,
                    username: data.newUsername
                });
                setIsError(false);
                setMessage("Username updated successfully!");
                usernameForm.reset();
            }
        } catch (error) {
            setIsError(true);
            if (__TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].isAxiosError(error) && error.response?.status === 409) {
                setMessage("Username already taken");
            } else if (__TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].isAxiosError(error) && error.response?.status === 401) {
                localStorage.removeItem("username");
                window.location.href = "/";
            } else {
                setMessage("Failed to update username");
            }
        } finally{
            setIsLoading(false);
        }
    };
    const handlePasswordUpdate = async (data)=>{
        if (!user) return;
        setIsLoading(true);
        setMessage("");
        try {
            // Include sessionToken in body for cross-site requests (cookie won't be sent due to sameSite:lax)
            const sessionToken = localStorage.getItem("sessionToken");
            const response = await __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].put(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getApiBaseUrl"])()}/api/profile/password`, {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
                sessionToken
            });
            if (response.data.success) {
                setIsError(false);
                setMessage("Password updated successfully!");
                passwordForm.reset();
            }
        } catch (error) {
            setIsError(true);
            if (__TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].isAxiosError(error)) {
                if (error.response?.status === 401) {
                    if (error.response.data?.error === "Current password is incorrect") {
                        setMessage("Current password is incorrect");
                    } else {
                        localStorage.removeItem("username");
                        window.location.href = "/";
                    }
                } else if (error.response?.status === 400) {
                    setMessage("New password must be different from current password");
                } else {
                    setMessage("Failed to update password");
                }
            } else {
                setMessage("Failed to update password");
            }
        } finally{
            setIsLoading(false);
        }
    };
    const handleLogout = async ()=>{
        try {
            // Send session token in body for cross-site logout (cookie won't be sent)
            const sessionToken = localStorage.getItem("sessionToken");
            await __TURBOPACK__imported__module__$5b$externals$5d2f$axios__$5b$external$5d$__$28$axios$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f$axios$29$__["default"].post(`${(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$api$2e$ts__$5b$ssr$5d$__$28$ecmascript$29$__["getApiBaseUrl"])()}/api/logout`, {
                sessionToken
            });
        } catch  {
        // Continue with logout even if server call fails
        }
        localStorage.removeItem("username");
        localStorage.removeItem("sessionToken");
        window.location.href = "/";
    };
    if (isCheckingAuth || !user) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
            className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].loadingContainer,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("p", {
                children: "Loading..."
            }, void 0, false, {
                fileName: "[project]/src/pages/profile.tsx",
                lineNumber: 265,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/pages/profile.tsx",
            lineNumber: 264,
            columnNumber: 7
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["Fragment"], {
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$head$2e$js__$5b$ssr$5d$__$28$ecmascript$29$__["default"], {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("title", {
                        children: [
                            "Profile - ",
                            user.username
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/pages/profile.tsx",
                        lineNumber: 273,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("meta", {
                        name: "description",
                        content: "Manage your profile"
                    }, void 0, false, {
                        fileName: "[project]/src/pages/profile.tsx",
                        lineNumber: 274,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("meta", {
                        name: "viewport",
                        content: "width=device-width, initial-scale=1"
                    }, void 0, false, {
                        fileName: "[project]/src/pages/profile.tsx",
                        lineNumber: 275,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("link", {
                        rel: "icon",
                        href: "/favicon.ico"
                    }, void 0, false, {
                        fileName: "[project]/src/pages/profile.tsx",
                        lineNumber: 276,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/pages/profile.tsx",
                lineNumber: 272,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].container,
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("nav", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].navbar,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].logo,
                                children: "ChampAI"
                            }, void 0, false, {
                                fileName: "[project]/src/pages/profile.tsx",
                                lineNumber: 281,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].navRight,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                                        onClick: ()=>router.push('/home'),
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].homeButton,
                                        children: "Home"
                                    }, void 0, false, {
                                        fileName: "[project]/src/pages/profile.tsx",
                                        lineNumber: 283,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].welcomeText,
                                        children: [
                                            "Welcome, ",
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("strong", {
                                                children: user.username
                                            }, void 0, false, {
                                                fileName: "[project]/src/pages/profile.tsx",
                                                lineNumber: 287,
                                                columnNumber: 24
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/pages/profile.tsx",
                                        lineNumber: 286,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                                        onClick: handleLogout,
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].logoutButton,
                                        children: "Logout"
                                    }, void 0, false, {
                                        fileName: "[project]/src/pages/profile.tsx",
                                        lineNumber: 289,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/pages/profile.tsx",
                                lineNumber: 282,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/pages/profile.tsx",
                        lineNumber: 280,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("main", {
                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].main,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("h1", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].pageTitle,
                                children: "Account Settings"
                            }, void 0, false, {
                                fileName: "[project]/src/pages/profile.tsx",
                                lineNumber: 296,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].grid,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].sidebar,
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].card,
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("h2", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                                                        children: "Profile Information"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 301,
                                                        columnNumber: 17
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoItem,
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoLabel,
                                                                children: "Username"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 303,
                                                                columnNumber: 19
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoValue,
                                                                children: user.username
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 304,
                                                                columnNumber: 19
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 302,
                                                        columnNumber: 17
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoItem,
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoLabel,
                                                                children: "Member Since"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 307,
                                                                columnNumber: 19
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoValue,
                                                                children: new Date(user.created_at).toLocaleDateString()
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 308,
                                                                columnNumber: 19
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 306,
                                                        columnNumber: 17
                                                    }, this),
                                                    user.last_login && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoItem,
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoLabel,
                                                                children: "Last Login"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 314,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].infoValue,
                                                                children: new Date(user.last_login).toLocaleString()
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 315,
                                                                columnNumber: 21
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 313,
                                                        columnNumber: 19
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/pages/profile.tsx",
                                                lineNumber: 300,
                                                columnNumber: 15
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].card,
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("h2", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                                                        children: "Settings"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 323,
                                                        columnNumber: 17
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                                                        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].menuItem} ${activeSection === "username" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].menuItemActive : ""}`,
                                                        onClick: ()=>{
                                                            setActiveSection("username");
                                                            setMessage("");
                                                        },
                                                        children: "Change Username"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 324,
                                                        columnNumber: 17
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                                                        className: `${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].menuItem} ${activeSection === "password" ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].menuItemActive : ""}`,
                                                        onClick: ()=>{
                                                            setActiveSection("password");
                                                            setMessage("");
                                                        },
                                                        children: "Change Password"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 330,
                                                        columnNumber: 17
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/pages/profile.tsx",
                                                lineNumber: 322,
                                                columnNumber: 15
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/pages/profile.tsx",
                                        lineNumber: 299,
                                        columnNumber: 13
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].content,
                                        children: [
                                            activeSection === "username" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].card,
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("h2", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                                                        children: "Change Username"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 342,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("form", {
                                                        onSubmit: usernameForm.handleSubmit(handleUsernameUpdate),
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].form,
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].inputGroup,
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("label", {
                                                                        htmlFor: "currentUsername",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].label,
                                                                        children: "Current Username"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 345,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("input", {
                                                                        id: "currentUsername",
                                                                        type: "text",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].input,
                                                                        value: user.username,
                                                                        disabled: true
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 348,
                                                                        columnNumber: 23
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 344,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].inputGroup,
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("label", {
                                                                        htmlFor: "newUsername",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].label,
                                                                        children: "New Username"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 358,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("input", {
                                                                        id: "newUsername",
                                                                        type: "text",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].input,
                                                                        placeholder: "Enter new username",
                                                                        ...usernameForm.register("newUsername", {
                                                                            required: "New username is required",
                                                                            minLength: {
                                                                                value: 3,
                                                                                message: "Username must be at least 3 characters"
                                                                            }
                                                                        })
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 361,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    usernameForm.formState.errors.newUsername && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].error,
                                                                        children: usernameForm.formState.errors.newUsername.message
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 372,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 357,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                                                                type: "submit",
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].button,
                                                                disabled: isLoading,
                                                                children: isLoading ? "Updating..." : "Update Username"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 376,
                                                                columnNumber: 21
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 343,
                                                        columnNumber: 19
                                                    }, this),
                                                    message && activeSection === "username" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("p", {
                                                        className: isError ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].errorMessage : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].successMessage,
                                                        children: message
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 382,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/pages/profile.tsx",
                                                lineNumber: 341,
                                                columnNumber: 17
                                            }, this),
                                            activeSection === "password" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].card,
                                                children: [
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("h2", {
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].cardTitle,
                                                        children: "Change Password"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 391,
                                                        columnNumber: 19
                                                    }, this),
                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("form", {
                                                        onSubmit: passwordForm.handleSubmit(handlePasswordUpdate),
                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].form,
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].inputGroup,
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("label", {
                                                                        htmlFor: "currentPassword",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].label,
                                                                        children: "Current Password"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 394,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("input", {
                                                                        id: "currentPassword",
                                                                        type: "password",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].input,
                                                                        placeholder: "Enter current password",
                                                                        ...passwordForm.register("currentPassword", {
                                                                            required: "Current password is required"
                                                                        })
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 397,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    passwordForm.formState.errors.currentPassword && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].error,
                                                                        children: passwordForm.formState.errors.currentPassword.message
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 407,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 393,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].inputGroup,
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("label", {
                                                                        htmlFor: "newPassword",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].label,
                                                                        children: "New Password"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 412,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("input", {
                                                                        id: "newPassword",
                                                                        type: "password",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].input,
                                                                        placeholder: "Enter new password",
                                                                        ...passwordForm.register("newPassword", {
                                                                            required: "New password is required",
                                                                            minLength: {
                                                                                value: 6,
                                                                                message: "Password must be at least 6 characters"
                                                                            }
                                                                        })
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 415,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    passwordForm.formState.errors.newPassword && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].error,
                                                                        children: passwordForm.formState.errors.newPassword.message
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 426,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 411,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("div", {
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].inputGroup,
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("label", {
                                                                        htmlFor: "confirmPassword",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].label,
                                                                        children: "Confirm New Password"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 431,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("input", {
                                                                        id: "confirmPassword",
                                                                        type: "password",
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].input,
                                                                        placeholder: "Confirm new password",
                                                                        ...passwordForm.register("confirmPassword", {
                                                                            required: "Please confirm your new password",
                                                                            validate: (value)=>value === passwordForm.watch("newPassword") || "Passwords do not match"
                                                                        })
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 434,
                                                                        columnNumber: 23
                                                                    }, this),
                                                                    passwordForm.formState.errors.confirmPassword && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("span", {
                                                                        className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].error,
                                                                        children: passwordForm.formState.errors.confirmPassword.message
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/src/pages/profile.tsx",
                                                                        lineNumber: 445,
                                                                        columnNumber: 25
                                                                    }, this)
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 430,
                                                                columnNumber: 21
                                                            }, this),
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("button", {
                                                                type: "submit",
                                                                className: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].button,
                                                                disabled: isLoading,
                                                                children: isLoading ? "Updating..." : "Update Password"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/pages/profile.tsx",
                                                                lineNumber: 449,
                                                                columnNumber: 21
                                                            }, this)
                                                        ]
                                                    }, void 0, true, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 392,
                                                        columnNumber: 19
                                                    }, this),
                                                    message && activeSection === "password" && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$externals$5d2f$react$2f$jsx$2d$dev$2d$runtime__$5b$external$5d$__$28$react$2f$jsx$2d$dev$2d$runtime$2c$__cjs$29$__["jsxDEV"])("p", {
                                                        className: isError ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].errorMessage : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$styles$2f$Profile$2e$module$2e$css__$5b$ssr$5d$__$28$css__module$29$__["default"].successMessage,
                                                        children: message
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/pages/profile.tsx",
                                                        lineNumber: 455,
                                                        columnNumber: 21
                                                    }, this)
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/src/pages/profile.tsx",
                                                lineNumber: 390,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/src/pages/profile.tsx",
                                        lineNumber: 339,
                                        columnNumber: 13
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/pages/profile.tsx",
                                lineNumber: 298,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/pages/profile.tsx",
                        lineNumber: 295,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/pages/profile.tsx",
                lineNumber: 279,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true);
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__05aa551d._.js.map