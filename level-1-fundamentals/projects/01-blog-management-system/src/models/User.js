const { ObjectId } = require('mongodb');

class User {
  constructor(data) {
    this.username = data.username;
    this.email = data.email;
    this.password = data.password;
    this.profile = {
      firstName: data.profile?.firstName || '',
      lastName: data.profile?.lastName || '',
      bio: data.profile?.bio || '',
      avatar: data.profile?.avatar || ''
    };
    this.role = data.role || 'user';
    this.status = data.status || 'active';
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Validate user data
   */
  static validate(data) {
    const errors = [];

    // Username validation
    if (!data.username || typeof data.username !== 'string') {
      errors.push('Username is required');
    } else if (data.username.length < 3 || data.username.length > 20) {
      errors.push('Username must be 3-20 characters');
    } else if (!/^[a-zA-Z0-9_]+$/.test(data.username)) {
      errors.push('Username must contain only alphanumeric characters and underscores');
    }

    // Email validation
    if (!data.email || typeof data.email !== 'string') {
      errors.push('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push('Invalid email format');
    }

    // Password validation
    if (!data.password || typeof data.password !== 'string') {
      errors.push('Password is required');
    } else if (data.password.length < 8) {
      errors.push('Password must be at least 8 characters');
    }

    // Profile validation
    if (data.profile) {
      if (data.profile.firstName && data.profile.firstName.length > 50) {
        errors.push('First name must be less than 50 characters');
      }
      if (data.profile.lastName && data.profile.lastName.length > 50) {
        errors.push('Last name must be less than 50 characters');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Convert to JSON (exclude password)
   */
  toJSON() {
    const { password, ...rest } = this;
    return rest;
  }
}

module.exports = User;

