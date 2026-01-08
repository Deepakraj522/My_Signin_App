import Head from "next/head";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import styles from "@/styles/Profile.module.css";
import { getApiBaseUrl, getDeepak1Url } from "@/utils/api";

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
  const [user, setUser] = useState<User | null>(null);
  const [message, setMessage] = useState<string>("");
  const [isError, setIsError] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<"username" | "password">("username");
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const usernameForm = useForm<UsernameForm>();
  const passwordForm = useForm<PasswordForm>();

  useEffect(() => {
    initAuth();
  }, []);

  const initAuth = async () => {
    // Check for SSO token in URL (from cross-domain redirect)
    const params = new URLSearchParams(window.location.search);
    const ssoToken = params.get('ssoToken');

    if (ssoToken) {
      // Remove ssoToken from URL first
      window.history.replaceState({}, document.title, window.location.pathname);

      // Validate SSO token to get cookie for this domain
      try {
        const response = await axios.post(`${getApiBaseUrl()}/api/sso/validate`, { ssoToken });
        if (response.data.success) {
          // SSO successful - clear the flag
          sessionStorage.removeItem('sso_attempted');
        }
      } catch (error) {
        console.error('SSO validation failed:', error);
        // Mark that SSO was attempted and failed
        sessionStorage.setItem('sso_attempted', 'true');
      }
    }

    // Try to fetch profile
    await fetchProfile();
    setIsCheckingAuth(false);
  };

  const redirectToLogin = () => {
    // Check if we already attempted SSO to prevent infinite loop
    if (sessionStorage.getItem('sso_attempted')) {
      // Already tried SSO, show error instead of redirecting
      setIsCheckingAuth(false);
      sessionStorage.removeItem('sso_attempted');
      alert('Authentication failed. Please login on deepak-1.com first.');
      return;
    }

    localStorage.removeItem("username");
    // Use clean URL (without query params) to avoid redirect loops
    const cleanUrl = `${window.location.origin}/profile`;
    const returnUrl = encodeURIComponent(cleanUrl);
    window.location.href = getDeepak1Url(`/?returnUrl=${returnUrl}`);
  };

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${getApiBaseUrl()}/api/profile`);
      setUser(response.data.user);
      localStorage.setItem("username", response.data.user.username);
      // Clear SSO attempt flag on success
      sessionStorage.removeItem('sso_attempted');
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
      const response = await axios.put(`${getApiBaseUrl()}/api/profile/username`, {
        newUsername: data.newUsername,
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
      const response = await axios.put(`${getApiBaseUrl()}/api/profile/password`, {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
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
      await axios.post(`${getApiBaseUrl()}/api/logout`);
    } catch {
      // Continue with logout even if server call fails
    }
    localStorage.removeItem("username");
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
          <div className={styles.logo}>MyApp</div>
          <div className={styles.navRight}>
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
