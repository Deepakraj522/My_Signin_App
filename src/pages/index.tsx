import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import axios from "axios";
import styles from "@/styles/Home.module.css";

// Configure axios to send cookies with requests
axios.defaults.withCredentials = true;

interface LoginForm {
  username: string;
  password: string;
}

export default function Home() {
  const router = useRouter();
  const [message, setMessage] = useState<string>("");
  const [isError, setIsError] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setMessage("");

    try {
      const response = await axios.post("http://localhost:5000/api/login", data);

      if (response.data.success) {
        setIsError(false);
        setMessage("Login successful! Redirecting...");
        // Store username in localStorage
        localStorage.setItem("username", data.username);
        // Redirect to profile page
        setTimeout(() => {
          router.push("/profile");
        }, 1000);
      }
    } catch (error) {
      setIsError(true);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setMessage("Invalid username or password");
      } else {
        setMessage("An error occurred. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Sign In</title>
        <meta name="description" content="Sign in to your account" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <div className={styles.page}>
        <main className={styles.main}>
          <div className={styles.formContainer}>
            <h1 className={styles.title}>Sign In</h1>

            <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
              <div className={styles.inputGroup}>
                <label htmlFor="username" className={styles.label}>
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  className={styles.input}
                  {...register("username", { required: "Username is required" })}
                />
                {errors.username && (
                  <span className={styles.error}>{errors.username.message}</span>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="password" className={styles.label}>
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className={styles.input}
                  {...register("password", { required: "Password is required" })}
                />
                {errors.password && (
                  <span className={styles.error}>{errors.password.message}</span>
                )}
              </div>

              <button
                type="submit"
                className={styles.button}
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            {message && (
              <p className={isError ? styles.errorMessage : styles.successMessage}>
                {message}
              </p>
            )}

            <p className={styles.linkText}>
              Don&apos;t have an account? <Link href="/signup" className={styles.link}>Sign Up</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  );
}
