require('dotenv').config();
const mysql = require('mysql2/promise');
const { Client } = require('@elastic/elasticsearch');

// MySQL connection
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, // Fixed variable name
  database: process.env.DB_NAME,
});

// Elasticsearch connection
const esClient = new Client({ node: process.env.ELASTICSEARCH_HOST });

async function indexProducts() {
  try {
    const [rows] = await db.execute('SELECT p_id, p_name, p_description, p_price, p_image FROM products');

    if (rows.length === 0) {
      console.log('No products found in MySQL database.');
      return;
    }

    // Prepare bulk operations node: process.env.ELASTIC_NODE
    const body = [];
    for (const product of rows) {
      body.push({ index: { _index: 'products', _id: product.p_id } });
      body.push({
        p_id: product.p_id,
        p_name: product.p_name,
        p_description: product.p_description,
        p_price: product.p_price,
        p_image: product.p_image,
      });
    }

    const { body: bulkResponse } = await esClient.bulk({ refresh: true, body });

    if (bulkResponse.errors) {
      console.error('Some products failed to index.');
    } else {
      console.log('🎉 All products indexed successfully.');
    }
  } catch (err) {
    console.error('❌ Error indexing products:', err.message);
    console.error(err.stack);
  } finally {
    process.exit(0);
  }
}

indexProducts();
