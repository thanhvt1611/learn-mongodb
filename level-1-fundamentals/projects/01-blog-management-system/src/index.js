const { connect, disconnect } = require('./config/database');
const UserService = require('./services/UserService');
const PostService = require('./services/PostService');
const CommentService = require('./services/CommentService');
const AnalyticsService = require('./services/AnalyticsService');

/**
 * Demo application
 */
async function main() {
  try {
    console.log('🚀 Blog Management System\n');

    // Connect to database
    await connect();

    // Demo: Get all users
    console.log('📋 Getting all users...');
    const users = await UserService.listUsers({}, { limit: 5 });
    console.log(`Found ${users.pagination.total} users\n`);

    // Demo: Get all posts
    console.log('📝 Getting all posts...');
    const posts = await PostService.listPosts({}, { limit: 5 });
    console.log(`Found ${posts.pagination.total} posts\n`);

    // Demo: Get analytics
    console.log('📊 Getting analytics...');
    const analytics = await AnalyticsService.getEngagementMetrics();
    console.log('Engagement Metrics:');
    console.log(`  Total Posts: ${analytics.totalPosts}`);
    console.log(`  Total Comments: ${analytics.totalComments}`);
    console.log(`  Avg Views: ${analytics.avgViews.toFixed(2)}`);
    console.log(`  Avg Likes: ${analytics.avgLikes.toFixed(2)}\n`);

    // Demo: Get posts by category
    console.log('📊 Posts by category...');
    const byCategory = await AnalyticsService.getPostsByCategory();
    byCategory.forEach(cat => {
      console.log(`  ${cat._id}: ${cat.count} posts (${cat.totalViews} views)`);
    });

    console.log('\n✅ Demo completed successfully!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await disconnect();
  }
}

main();

