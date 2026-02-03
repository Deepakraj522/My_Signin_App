import Head from "next/head";
import { useRouter } from "next/router";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import styles from "@/styles/Profile.module.css";
import { getApiBaseUrl, getDeepak1Url, isDeepak1 } from "@/utils/api";

axios.defaults.withCredentials = true;

interface UsernameForm {
  newUsername: string;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface User {
  id: number;
  username: string;
  created_at: string;
  last_login: string;
}

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [message, setMessage] = useState<string>("");
  const [isError, setIsError] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<"username" | "password">("username");
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const usernameForm = useForm<UsernameForm>();
  const passwordForm = useForm<PasswordForm>();

  // Read ssoToken BEFORE cleaning URL, then run auth
  useEffect(() => {
    // Read token first
    const params = new URLSearchParams(window.location.search);
    const token = params.get('ssoToken');

    // Clean URL immediately using Next.js router (remove ssoToken from address bar)
    if (token) {
      router.replace('/profile', undefined, { shallow: true });
    }

    // Now run auth with the token we saved
    initAuth(token);
  }, []);

  // Single Log-Out: Periodic session check to detect logout from other domains
  // NOTE: Only works on deepak-1 (same domain as API) because sameSite:lax cookies
  // are not sent from deepak-2 (cross-site). deepak-2 relies on SSO redirect flow.
  useEffect(() => {
    // Only run on deepak-1 (where cookies work with the API)
    // Don't start polling until initial auth is complete AND user is loaded
    if (!isDeepak1() || isCheckingAuth || !user) return;

    const SESSION_CHECK_INTERVAL = 5000; // Check every 5 seconds

    const checkSession = async () => {
      try {
        const response = await axios.get(`${getApiBaseUrl()}/api/sso/check`);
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
    return () => clearInterval(intervalId);
  }, [isCheckingAuth, user]);

  const initAuth = async (ssoToken: string | null) => {
    // Process SSO token if provided
    if (ssoToken) {
      // Mark that we're processing SSO
      sessionStorage.setItem('sso_processing', 'true');

      // Validate SSO token and get user data directly
      try {
        const response = await axios.get(`${getApiBaseUrl()}/api/sso/validate?ssoToken=${encodeURIComponent(ssoToken)}`);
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

  const redirectToLogin = () => {
    // Track SSO attempts to prevent infinite loops
    const attempts = parseInt(sessionStorage.getItem('sso_attempts') || '0', 10);

    if (attempts >= 2) {
      // Too many attempts, stop and show login page without returnUrl
      sessionStorage.removeItem('sso_attempts');
      sessionStorage.removeItem('sso_attempted');
      sessionStorage.removeItem('sso_processing');
      // Redirect to deepak-1 login page (user needs to login fresh)
      window.location.href = getDeepak1Url('/');
      return;
    }

    // Increment attempt counter
    sessionStorage.setItem('sso_attempts', String(attempts + 1));

    localStorage.removeItem("username");
    // Redirect to login with returnUrl so user comes back after authentication
    const cleanUrl = `${window.location.origin}/profile`;
    const returnUrl = encodeURIComponent(cleanUrl);
    window.location.href = getDeepak1Url(`/?returnUrl=${returnUrl}`);
  };

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${getApiBaseUrl()}/api/profile`);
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
    } catch {
      // Not authenticated - redirect to login
      redirectToLogin();
    }
  };

  const handleUsernameUpdate = async (data: UsernameForm) => {
    if (!user) return;
    setIsLoading(true);
    setMessage("");

    try {
      // Include sessionToken in body for cross-site requests (cookie won't be sent due to sameSite:lax)
      const sessionToken = localStorage.getItem("sessionToken");
      const response = await axios.put(`${getApiBaseUrl()}/api/profile/username`, {
        newUsername: data.newUsername,
        sessionToken,
      });

      if (response.data.success) {
        localStorage.setItem("username", data.newUsername);
        setUser({ ...user, username: data.newUsername });
        setIsError(false);
        setMessage("Username updated successfully!");
        usernameForm.reset();
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        setMessage("Username already taken");
      } else if (axios.isAxiosError(error) && error.response?.status === 401) {
        localStorage.removeItem("username");
        window.location.href = "/";
      } else {
        setMessage("Failed to update username");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordUpdate = async (data: PasswordForm) => {
    if (!user) return;
    setIsLoading(true);
    setMessage("");

    try {
      // Include sessionToken in body for cross-site requests (cookie won't be sent due to sameSite:lax)
      const sessionToken = localStorage.getItem("sessionToken");
      const response = await axios.put(`${getApiBaseUrl()}/api/profile/password`, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        sessionToken,
      });

      if (response.data.success) {
        setIsError(false);
        setMessage("Password updated successfully!");
        passwordForm.reset();
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error)) {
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
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      // Send session token in body for cross-site logout (cookie won't be sent)
      const sessionToken = localStorage.getItem("sessionToken");
      await axios.post(`${getApiBaseUrl()}/api/logout`, { sessionToken });
    } catch {
      // Continue with logout even if server call fails
    }
    localStorage.removeItem("username");
    localStorage.removeItem("sessionToken");
    window.location.href = "/";
  };

  if (isCheckingAuth || !user) {
    return (
      <div className={styles.loadingContainer}>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Profile - {user.username}</title>
        <meta name="description" content="Manage your profile" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className={styles.container}>
        <nav className={styles.navbar}>
          <div className={styles.logo}>ChampAI</div>
          <div className={styles.navRight}>
            <button onClick={() => router.push('/home')} className={styles.homeButton}>
              Home
            </button>
            <span className={styles.welcomeText}>
              Welcome, <strong>{user.username}</strong>
            </span>
            <button onClick={handleLogout} className={styles.logoutButton}>
              Logout
            </button>
          </div>
        </nav>

        <main className={styles.main}>
          <h1 className={styles.pageTitle}>Account Settings</h1>

          <div className={styles.grid}>
            <div className={styles.sidebar}>
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>Profile Information</h2>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Username</span>
                  <span className={styles.infoValue}>{user.username}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoLabel}>Member Since</span>
                  <span className={styles.infoValue}>
                    {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
                {user.last_login && (
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>Last Login</span>
                    <span className={styles.infoValue}>
                      {new Date(user.last_login).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              <div className={styles.card}>
                <h2 className={styles.cardTitle}>Settings</h2>
                <button
                  className={`${styles.menuItem} ${activeSection === "username" ? styles.menuItemActive : ""}`}
                  onClick={() => { setActiveSection("username"); setMessage(""); }}
                >
                  Change Username
                </button>
                <button
                  className={`${styles.menuItem} ${activeSection === "password" ? styles.menuItemActive : ""}`}
                  onClick={() => { setActiveSection("password"); setMessage(""); }}
                >
                  Change Password
                </button>
              </div>
            </div>

            <div className={styles.content}>
              {activeSection === "username" && (
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}>Change Username</h2>
                  <form onSubmit={usernameForm.handleSubmit(handleUsernameUpdate)} className={styles.form}>
                    <div className={styles.inputGroup}>
                      <label htmlFor="currentUsername" className={styles.label}>
                        Current Username
                      </label>
                      <input
                        id="currentUsername"
                        type="text"
                        className={styles.input}
                        value={user.username}
                        disabled
                      />
                    </div>

                    <div className={styles.inputGroup}>
                      <label htmlFor="newUsername" className={styles.label}>
                        New Username
                      </label>
                      <input
                        id="newUsername"
                        type="text"
                        className={styles.input}
                        placeholder="Enter new username"
                        {...usernameForm.register("newUsername", {
                          required: "New username is required",
                          minLength: { value: 3, message: "Username must be at least 3 characters" }
                        })}
                      />
                      {usernameForm.formState.errors.newUsername && (
                        <span className={styles.error}>{usernameForm.formState.errors.newUsername.message}</span>
                      )}
                    </div>

                    <button type="submit" className={styles.button} disabled={isLoading}>
                      {isLoading ? "Updating..." : "Update Username"}
                    </button>
                  </form>

                  {message && activeSection === "username" && (
                    <p className={isError ? styles.errorMessage : styles.successMessage}>
                      {message}
                    </p>
                  )}
                </div>
              )}

              {activeSection === "password" && (
                <div className={styles.card}>
                  <h2 className={styles.cardTitle}>Change Password</h2>
                  <form onSubmit={passwordForm.handleSubmit(handlePasswordUpdate)} className={styles.form}>
                    <div className={styles.inputGroup}>
                      <label htmlFor="currentPassword" className={styles.label}>
                        Current Password
                      </label>
                      <input
                        id="currentPassword"
                        type="password"
                        className={styles.input}
                        placeholder="Enter current password"
                        {...passwordForm.register("currentPassword", {
                          required: "Current password is required"
                        })}
                      />
                      {passwordForm.formState.errors.currentPassword && (
                        <span className={styles.error}>{passwordForm.formState.errors.currentPassword.message}</span>
                      )}
                    </div>

                    <div className={styles.inputGroup}>
                      <label htmlFor="newPassword" className={styles.label}>
                        New Password
                      </label>
                      <input
                        id="newPassword"
                        type="password"
                        className={styles.input}
                        placeholder="Enter new password"
                        {...passwordForm.register("newPassword", {
                          required: "New password is required",
                          minLength: { value: 6, message: "Password must be at least 6 characters" }
                        })}
                      />
                      {passwordForm.formState.errors.newPassword && (
                        <span className={styles.error}>{passwordForm.formState.errors.newPassword.message}</span>
                      )}
                    </div>

                    <div className={styles.inputGroup}>
                      <label htmlFor="confirmPassword" className={styles.label}>
                        Confirm New Password
                      </label>
                      <input
                        id="confirmPassword"
                        type="password"
                        className={styles.input}
                        placeholder="Confirm new password"
                        {...passwordForm.register("confirmPassword", {
                          required: "Please confirm your new password",
                          validate: value => value === passwordForm.watch("newPassword") || "Passwords do not match"
                        })}
                      />
                      {passwordForm.formState.errors.confirmPassword && (
                        <span className={styles.error}>{passwordForm.formState.errors.confirmPassword.message}</span>
                      )}
                    </div>

                    <button type="submit" className={styles.button} disabled={isLoading}>
                      {isLoading ? "Updating..." : "Update Password"}
                    </button>
                  </form>

                  {message && activeSection === "password" && (
                    <p className={isError ? styles.errorMessage : styles.successMessage}>
                      {message}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
