// Auth utility functions
class AuthManager {
  constructor() {
    this.token = localStorage.getItem('token');
    this.refreshTimeout = null;
    this.setupTokenRefresh();
  }

  // Set token and save to localStorage
  setToken(token) {
    this.token = token;
    localStorage.setItem('token', token);
    this.setupTokenRefresh();
  }

  // Get current token
  getToken() {
    return this.token;
  }

  // Remove token and clear localStorage
  clearToken() {
    this.token = null;
    localStorage.removeItem('token');
    if (this.refreshTimeout) {
      clearTimeout(this.refreshTimeout);
    }
  }

  // Check if user is logged in
  isLoggedIn() {
    return !!this.token;
  }

  // Setup automatic token refresh
  setupTokenRefresh() {
    if (!this.token) return;

    try {
      const payload = JSON.parse(atob(this.token.split('.')[1]));
      const expirationTime = payload.exp * 1000; // Convert to milliseconds
      const currentTime = Date.now();
      const timeUntilExpiry = expirationTime - currentTime;
      
      // Refresh token 1 hour before expiry
      const refreshTime = Math.max(timeUntilExpiry - (60 * 60 * 1000), 60000); // At least 1 minute
      
      if (this.refreshTimeout) {
        clearTimeout(this.refreshTimeout);
      }

      this.refreshTimeout = setTimeout(() => {
        this.refreshToken();
      }, refreshTime);

    } catch (error) {
      console.error('Error parsing token:', error);
      this.clearToken();
    }
  }

  // Refresh token automatically
  async refreshToken() {
    if (!this.token) return;

    try {
              const response = await fetch('http://localhost:3000/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: this.token })
      });

      if (response.ok) {
        const data = await response.json();
        this.setToken(data.token);
        console.log('Token refreshed successfully');
      } else {
        console.log('Token refresh failed, redirecting to login');
        this.clearToken();
        this.redirectToLogin();
      }
    } catch (error) {
      console.error('Error refreshing token:', error);
      this.clearToken();
      this.redirectToLogin();
    }
  }

  // Redirect to login page
  redirectToLogin() {
    if (window.location.pathname !== '/signin.html' && window.location.pathname !== '/signup.html') {
      window.location.href = '/signin.html';
    }
  }

  // Add authorization header to fetch requests
  async fetchWithAuth(url, options = {}) {
    if (!this.token) {
      this.redirectToLogin();
      return;
    }

    const headers = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
      ...options.headers
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      if (response.status === 401) {
        // Token might be expired, try to refresh
        await this.refreshToken();
        
        // Retry the request with new token
        if (this.token) {
          headers.Authorization = `Bearer ${this.token}`;
          return await fetch(url, {
            ...options,
            headers
          });
        } else {
          this.redirectToLogin();
          return;
        }
      }

      return response;
    } catch (error) {
      console.error('Fetch error:', error);
      throw error;
    }
  }

  // Check token validity on page load
  checkTokenValidity() {
    if (!this.token) {
      this.redirectToLogin();
      return false;
    }

    try {
      const payload = JSON.parse(atob(this.token.split('.')[1]));
      const currentTime = Date.now() / 1000;
      
      if (payload.exp < currentTime) {
        // Token is expired, try to refresh
        this.refreshToken();
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Invalid token:', error);
      this.clearToken();
      this.redirectToLogin();
      return false;
    }
  }
}

// Initialize auth manager
const authManager = new AuthManager();

// Check token validity on page load (except for login/signup pages)
if (!window.location.pathname.includes('signin.html') && 
    !window.location.pathname.includes('signup.html') && 
    !window.location.pathname.includes('index.html')) {
  authManager.checkTokenValidity();
}

// Export for use in other scripts
window.authManager = authManager; 