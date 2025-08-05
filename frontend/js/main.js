document.addEventListener("DOMContentLoaded", () => {
  fetchCategories();

  document.getElementById("allProductsBtn").addEventListener("click", () => {
    window.location.href = "products.html"; // Navigate to products page
  });

  document.getElementById("searchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const query = document.getElementById("searchInput").value;
    if (!query) return;
    window.location.href = `search.html?query=${encodeURIComponent(query)}`;
  });
});

async function fetchCategories() {
  try {
    const res = await fetch("http://localhost:3000/api/categories");
    const categories = await res.json();
    renderCategories(categories);
  } catch (err) {
    console.error("Error fetching categories", err);
    document.getElementById("categoriesRow").innerHTML = "<p>Error loading categories.</p>";
  }
}

function renderCategories(categories) {
  const container = document.getElementById("categoriesRow");
  container.innerHTML = "";
  if (!categories || categories.length === 0) {
    container.innerHTML = "<p>No categories found.</p>";
    return;
  }

  categories.forEach(cat => {
    const col = document.createElement("div");
    col.className = "col-md-3 mb-3";
    col.innerHTML = `
      <div class="card h-100 category-card">
        <div class="card-body">
          <h5 class="card-title">${cat.name}</h5>
          <p class="card-text">${cat.description || ''}</p>
          <button class="btn btn-primary" onclick="viewCategoryProducts(${cat.id}, '${cat.name}')">View Products</button>
        </div>
      </div>
    `;
    container.appendChild(col);
  });
}

function viewCategoryProducts(categoryId, categoryName) {
  window.location.href = `category.html?id=${categoryId}&name=${encodeURIComponent(categoryName)}`;
}
