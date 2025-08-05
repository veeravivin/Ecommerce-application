const express = require('express');
const router = express.Router();
const db = require('../db'); // use this consistently

// ✅ Search products by query string (name or description)
router.get('/search', async (req, res) => {
  const { query } = req.query;
  try {
    // Parse natural language query for price and category
    const searchParams = parseSearchQuery(query);
    
    let sqlQuery = 'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1';
    let params = [];
    
    // Always search the original query in product names and descriptions
    if (query && query.trim()) {
      sqlQuery += ' AND (p.p_name LIKE ? OR p.p_description LIKE ?)';
      params.push(`%${query}%`, `%${query}%`);
    }
    
    // Add category filter (only if it's a specific category-only search)
    if (searchParams.category && searchParams.category !== query.toLowerCase() && !searchParams.text) {
      sqlQuery += ' AND c.name LIKE ?';
      params.push(`%${searchParams.category}%`);
    }
    
    // Add price filter
    if (searchParams.maxPrice) {
      sqlQuery += ' AND p.p_price <= ?';
      params.push(searchParams.maxPrice);
    }
    
    if (searchParams.minPrice) {
      sqlQuery += ' AND p.p_price >= ?';
      params.push(searchParams.minPrice);
    }
    
    // Add price range filter
    if (searchParams.priceRange) {
      sqlQuery += ' AND p.p_price BETWEEN ? AND ?';
      params.push(searchParams.priceRange.min, searchParams.priceRange.max);
    }
    
    const [results] = await db.query(sqlQuery, params);
    res.json(results);
  } catch (err) {
    console.error('❌ Search failed:', err);
    res.status(500).json({ message: 'Search failed' });
  }
});

// Helper function to parse natural language search queries
function parseSearchQuery(query) {
  const result = {
    text: '',
    category: '',
    maxPrice: null,
    minPrice: null,
    priceRange: null
  };
  
  if (!query) return result;
  
  const lowerQuery = query.toLowerCase();
  
  // Extract price information
  const pricePatterns = [
    /under\s*(\d+)/i,
    /below\s*(\d+)/i,
    /less\s*than\s*(\d+)/i,
    /upto\s*(\d+)/i,
    /maximum\s*(\d+)/i,
    /above\s*(\d+)/i,
    /more\s*than\s*(\d+)/i,
    /minimum\s*(\d+)/i,
    /between\s*(\d+)\s*and\s*(\d+)/i,
    /(\d+)\s*to\s*(\d+)/i,
    /(\d+)\s*-\s*(\d+)/i
  ];
  
  // Check for price patterns
  for (let pattern of pricePatterns) {
    const match = lowerQuery.match(pattern);
    if (match) {
      if (pattern.source.includes('between') || pattern.source.includes('to') || pattern.source.includes('-')) {
        // Range pattern
        result.priceRange = {
          min: parseInt(match[1]),
          max: parseInt(match[2])
        };
      } else if (pattern.source.includes('above') || pattern.source.includes('more') || pattern.source.includes('minimum')) {
        // Minimum price
        result.minPrice = parseInt(match[1]);
      } else {
        // Maximum price
        result.maxPrice = parseInt(match[1]);
      }
      break;
    }
  }
  
  // Extract category information
  const categories = [
    'mobile', 'phone', 'smartphone', 'electronics', 'laptop', 'computer', 
    'tablet', 'watch', 'camera', 'headphone', 'speaker', 'tv', 'television',
    'fashion', 'clothing', 'shoes', 'accessories', 'books', 'sports', 'toys',
    'home', 'kitchen', 'furniture', 'grocery', 'food', 'beauty', 'health'
  ];
  
  for (let category of categories) {
    if (lowerQuery.includes(category)) {
      result.category = category;
      break;
    }
  }
  
  // Extract remaining text (remove price and category terms)
  let textQuery = query;
  
  // Remove price-related terms
  textQuery = textQuery.replace(/under\s*\d+/gi, '');
  textQuery = textQuery.replace(/below\s*\d+/gi, '');
  textQuery = textQuery.replace(/less\s*than\s*\d+/gi, '');
  textQuery = textQuery.replace(/upto\s*\d+/gi, '');
  textQuery = textQuery.replace(/maximum\s*\d+/gi, '');
  textQuery = textQuery.replace(/above\s*\d+/gi, '');
  textQuery = textQuery.replace(/more\s*than\s*\d+/gi, '');
  textQuery = textQuery.replace(/minimum\s*\d+/gi, '');
  textQuery = textQuery.replace(/between\s*\d+\s*and\s*\d+/gi, '');
  textQuery = textQuery.replace(/\d+\s*to\s*\d+/gi, '');
  textQuery = textQuery.replace(/\d+\s*-\s*\d+/gi, '');
  
  // Remove category terms
  for (let category of categories) {
    textQuery = textQuery.replace(new RegExp(category, 'gi'), '');
  }
  
  // Clean up extra spaces
  result.text = textQuery.trim();
  
  return result;
}

// ✅ Get all products
router.get('/all', async (req, res) => {
  try {
    const [results] = await db.query('SELECT * FROM products');
    res.json(results);
  } catch (error) {
    console.error("❌ Error fetching all products:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ✅ Get products by category ID
router.get("/category/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM products WHERE category_id = ?", [req.params.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});

// ✅ Get single product by ID
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM products WHERE p_id = ?", [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error("Error fetching product:", err);
    res.status(500).json({ error: "Failed to fetch product" });
  }
});


// GET all products with pagination
router.get('/', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10; // Changed back to 10
  const offset = (page - 1) * limit;

  try {
    const [products] = await db.query('SELECT * FROM products LIMIT ? OFFSET ?', [limit, offset]);
    const [countRows] = await db.query('SELECT COUNT(*) AS count FROM products');
    const totalProducts = countRows[0].count;
    const totalPages = Math.ceil(totalProducts / limit);

    res.json({ products, totalPages });
  } catch (err) {
    console.error('Error fetching products:', err);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});


module.exports = router;
