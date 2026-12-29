const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD'
});

export default function CatalogResults({
  session,
  query,
  category,
  page,
  searchResult,
  searchLoading,
  isDebouncing,
  searchError,
  actionError,
  actionNotice,
  hidingId,
  queryInputRef,
  onQueryChange,
  onCategoryChange,
  onPageChange,
  onHide
}) {
  return (
    <section aria-labelledby="catalog-title">
      <div className="page-heading mb-4">
        <p className="eyebrow mb-2">PRODUCT CATALOG</p>
        <h1 id="catalog-title" className="display-6 fw-semibold mb-2">Find a product</h1>
        <p className="text-secondary mb-0">Search active products by name prefix or category.</p>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 p-md-4">
          <div className="row g-3 align-items-start">
            <div className="col-12 col-md-8">
              <label className="form-label" htmlFor="product-query">Name prefix</label>
              <input
                ref={queryInputRef}
                id="product-query"
                className="form-control"
                type="search"
                value={query}
                onChange={onQueryChange}
                placeholder="Start typing a product name"
                aria-describedby="prefix-help"
              />
              <div id="prefix-help" className="form-text">Search matches from the beginning of a name.</div>
            </div>
            <div className="col-12 col-md-4">
              <label className="form-label" htmlFor="category-filter">Category</label>
              <select
                id="category-filter"
                className="form-select"
                value={category}
                onChange={onCategoryChange}
              >
                <option value="">All categories</option>
                <option value="TOOLS">TOOLS</option>
                <option value="OFFICE">OFFICE</option>
                <option value="ELECTRONICS">ELECTRONICS</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h5 mb-1">Search results</h2>
          {searchResult && (
            <p className="text-secondary small mb-0">
              {searchResult.total.toLocaleString()} {searchResult.total === 1 ? 'product' : 'products'} found
            </p>
          )}
        </div>
        {(isDebouncing || searchLoading) && (
          <span className="small text-secondary" role="status" aria-live="polite">
            {isDebouncing ? 'Waiting to search…' : 'Loading products…'}
          </span>
        )}
      </div>

      {searchError && <div className="alert alert-danger" role="alert">{searchError}</div>}
      {actionError && <div className="alert alert-danger" role="alert">{actionError}</div>}
      {actionNotice && <div className="alert alert-success" role="status">{actionNotice}</div>}

      {searchResult && searchResult.items.length > 0 && (
        <div className="table-responsive card border-0 shadow-sm">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category</th>
                <th scope="col" className="text-end">Price</th>
                {session.role === 'ADMIN' && <th scope="col" className="text-end">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {searchResult.items.map((product) => (
                <tr key={product.id}>
                  <th scope="row">
                    <span className="d-block">{product.name}</span>
                    <span className="small text-secondary">{product.id}</span>
                  </th>
                  <td>{product.category}</td>
                  <td className="text-end text-nowrap">{currency.format(product.priceCents / 100)}</td>
                  {session.role === 'ADMIN' && (
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => onHide(product)}
                        disabled={hidingId === product.id}
                        aria-label={`Hide ${product.name}`}
                      >
                        {hidingId === product.id ? 'Hiding…' : 'Hide'}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {searchResult && (searchResult.items.length > 0 || page > 0) && (
        <nav className="d-flex justify-content-between align-items-center gap-3 mt-3" aria-label="Search result pages">
          <button
            className="btn btn-outline-secondary"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 0 || searchLoading}
          >
            Previous
          </button>
          <span className="small text-secondary" aria-live="polite">
            Page {page + 1} of {searchResult.totalPages}
          </span>
          <button
            className="btn btn-outline-secondary"
            onClick={() => onPageChange(page + 1)}
            disabled={page + 1 >= searchResult.totalPages || searchLoading}
          >
            Next
          </button>
        </nav>
      )}

      {searchResult && searchResult.items.length === 0 && !searchLoading && !searchError && (
        <div className="empty-state card border-0 shadow-sm text-center p-4 p-md-5">
          <h3 className="h5">No products found</h3>
          <p className="text-secondary mb-0">Try a different name prefix or category.</p>
        </div>
      )}
    </section>
  );
}
