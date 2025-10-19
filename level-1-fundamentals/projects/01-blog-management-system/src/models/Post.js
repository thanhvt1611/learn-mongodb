const { ObjectId } = require('mongodb');

class Post {
  constructor(data) {
    this.title = data.title;
    this.slug = this.generateSlug(data.title);
    this.content = data.content;
    this.excerpt = data.excerpt || data.content.substring(0, 150);
    this.author = new ObjectId(data.author);
    this.category = data.category || 'general';
    this.tags = data.tags || [];
    this.status = data.status || 'draft';
    this.views = 0;
    this.likes = 0;
    this.comments = [];
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Generate slug from title
   */
  generateSlug(title) {
    return title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Validate post data
   */
  static validate(data) {
    const errors = [];

    // Title validation
    if (!data.title || typeof data.title !== 'string') {
      errors.push('Title is required');
    } else if (data.title.length < 5 || data.title.length > 200) {
      errors.push('Title must be 5-200 characters');
    }

    // Content validation
    if (!data.content || typeof data.content !== 'string') {
      errors.push('Content is required');
    } else if (data.content.length < 50) {
      errors.push('Content must be at least 50 characters');
    }

    // Category validation
    const validCategories = ['general', 'technology', 'lifestyle', 'business', 'other'];
    if (data.category && !validCategories.includes(data.category)) {
      errors.push(`Category must be one of: ${validCategories.join(', ')}`);
    }

    // Tags validation
    if (data.tags) {
      if (!Array.isArray(data.tags)) {
        errors.push('Tags must be an array');
      } else if (data.tags.length > 5) {
        errors.push('Maximum 5 tags allowed');
      }
    }

    // Author validation
    if (!data.author) {
      errors.push('Author is required');
    } else if (!ObjectId.isValid(data.author)) {
      errors.push('Invalid author ID');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = Post;

