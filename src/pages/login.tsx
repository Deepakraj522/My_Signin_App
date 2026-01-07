import { useForm } from 'react-hook-form';
import axios from 'axios';
import { useState } from 'react';

const Login = () => {
  const { register, handleSubmit } = useForm();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const onSubmit = async (data: any) => {
    try {
      // Send the form data to your backend login API
      const response = await axios.post('http://localhost:5000/api/login', data);
      
      if (response.data.success) {
        // Redirect or show a success message
        alert('Login successful!');
      }
    } catch (error) {
      setErrorMessage('Invalid credentials, please try again.');
    }
  };

  return (
    <div>
      <h1>Login</h1>
      {errorMessage && <p style={{ color: 'red' }}>{errorMessage}</p>}
      <form onSubmit={handleSubmit(onSubmit)}>
        <input 
          {...register('username')} 
          placeholder="Username" 
          required 
        />
        <input 
          {...register('password')} 
          type="password" 
          placeholder="Password" 
          required 
        />
        <button type="submit">Sign In</button>
      </form>
    </div>
  );
};

export default Login;
