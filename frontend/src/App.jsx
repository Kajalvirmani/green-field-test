import { useEffect, useRef, useState } from 'react';
import './App.css';
import CatalogResults from './components/CatalogResults.jsx';
import LoginForm from './components/LoginForm.jsx';

const PAGE_SIZE = 20;

async function responseError(response) {
  try {
    const body = await response.json();
    return body.detail || body.message || body.error || `Request failed (${response.status}).`;
  } catch {
    return `Request failed (${response.status}).`;
  }
}

export default function App() {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [session, setSession] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(0);
  const [searchResult, setSearchResult] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionNotice, setActionNotice] = useState('');
  const [hidingId, setHidingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const searchRequest = useRef({ id: 0, controller: null });
  const usernameInputRef = useRef(null);
  const searchInputRef = useRef(null);
  const focusAfterSessionChange = useRef(null);

  function invalidateSearch() {
    searchRequest.current.id += 1;
    searchRequest.current.controller?.abort();
    searchRequest.current.controller = null;
    setSearchLoading(false);
  }

  function clearActionFeedback() {
    setActionError('');
    setActionNotice('');
  }

  function expireSession(message) {
    invalidateSearch();
    focusAfterSessionChange.current = 'login';
    setSession(null);
    setSearchResult(null);
    setSearchError('');
    setLoginNotice(message);
    setLoginError('');
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!actionNotice) return undefined;
    const timer = window.setTimeout(() => setActionNotice(''), 4000);
    return () => window.clearTimeout(timer);
  }, [actionNotice]);

  useEffect(() => {
    if (!session || query !== debouncedQuery) return undefined;

    const controller = new AbortController();
    const requestId = searchRequest.current.id + 1;
    searchRequest.current.controller?.abort();
    searchRequest.current = { id: requestId, controller };
    setSearchLoading(true);
    setSearchError('');

    const params = new URLSearchParams({
      q: debouncedQuery,
      category,
      page: String(page),
      size: String(PAGE_SIZE)
    });

    async function loadResults() {
      try {
        const response = await fetch(`/api/products/search?${params}`, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
          signal: controller.signal
        });

        if (response.status === 401) {
          if (searchRequest.current.id === requestId) {
            expireSession('Your session expired. Please sign in again.');
          }
          return;
        }
        if (!response.ok) {
          throw new Error(await responseError(response));
        }

        const data = await response.json();
        if (!data || !Array.isArray(data.items)) {
          throw new Error('The search service returned an invalid response.');
        }
        if (searchRequest.current.id === requestId) {
          setSearchResult(data);
        }
      } catch (error) {
        if (error.name !== 'AbortError' && searchRequest.current.id === requestId) {
          setSearchError(error.message || 'Unable to load products.');
        }
      } finally {
        if (searchRequest.current.id === requestId) {
          setSearchLoading(false);
          searchRequest.current.controller = null;
        }
      }
    }

    loadResults();

    return () => {
      controller.abort();
      if (searchRequest.current.id === requestId) {
        searchRequest.current.id += 1;
        searchRequest.current.controller = null;
      }
    };
  }, [session, query, debouncedQuery, category, page, refreshKey]);

  useEffect(() => {
    if (focusAfterSessionChange.current === 'catalog' && session) {
      searchInputRef.current?.focus();
    } else if (focusAfterSessionChange.current === 'login' && !session) {
      usernameInputRef.current?.focus();
    }
    focusAfterSessionChange.current = null;
  }, [session]);

  function handleCredentialsChange(field, value) {
    setCredentials((current) => ({ ...current, [field]: value }));
    setLoginError('');
    setLoginNotice('');
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError('');
    setLoginNotice('');
    setLoggingIn(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: credentials.username.trim(),
          password: credentials.password
        })
      });

      if (!response.ok) {
        throw new Error(await responseError(response));
      }

      const data = await response.json();
      if (!data.accessToken || !data.role) {
        throw new Error('The sign-in service returned an invalid response.');
      }
      focusAfterSessionChange.current = 'catalog';
      setSession({ accessToken: data.accessToken, role: data.role });
      setCredentials({ username: '', password: '' });
      setSearchResult(null);
      setPage(0);
    } catch (error) {
      setLoginError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  }

  function handleSignOut() {
    invalidateSearch();
    focusAfterSessionChange.current = 'login';
    setSession(null);
    setSearchResult(null);
    setQuery('');
    setDebouncedQuery('');
    setCategory('');
    setPage(0);
    setSearchError('');
    clearActionFeedback();
    setLoginError('');
    setLoginNotice('You have signed out.');
  }

  function handleQueryChange(event) {
    invalidateSearch();
    setSearchError('');
    clearActionFeedback();
    setQuery(event.target.value);
    setPage(0);
  }

  function handleCategoryChange(event) {
    invalidateSearch();
    setSearchError('');
    clearActionFeedback();
    setCategory(event.target.value);
    setPage(0);
  }

  function changePage(nextPage) {
    invalidateSearch();
    setSearchError('');
    clearActionFeedback();
    setPage(nextPage);
  }

  async function hideProduct(product) {
    if (!session || session.role !== 'ADMIN') return;

    setHidingId(product.id);
    clearActionFeedback();
    try {
      const response = await fetch(
        `/api/products/${encodeURIComponent(product.id)}/visibility`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ active: false })
        }
      );

      if (response.status === 401) {
        expireSession('Your session expired. Please sign in again.');
        return;
      }
      if (!response.ok) {
        throw new Error(await responseError(response));
      }

      searchInputRef.current?.focus();
      if (page > 0 && searchResult?.items.length === 1) {
        invalidateSearch();
        setSearchResult(null);
        setSearchError('');
        setActionNotice(`${product.name} was hidden. Showing the previous page.`);
        setPage((current) => current - 1);
      } else {
        setActionNotice(`${product.name} was hidden.`);
        setRefreshKey((current) => current + 1);
      }
    } catch (error) {
      setActionError(error.message || `Unable to hide ${product.name}.`);
    } finally {
      setHidingId(null);
    }
  }

  return (
    <main className="app-shell min-vh-100">
      <header className="app-header">
        <div className="container d-flex align-items-center justify-content-between gap-3 py-3">
          <a className="brand-link" href="/" aria-label="Catalog Search home">
            <span className="brand-mark" aria-hidden="true">C</span>
            <span>
              <span className="brand-name d-block">Catalog</span>
              <span className="brand-caption d-block">Product search</span>
            </span>
          </a>
          {session && (
            <div className="d-flex align-items-center gap-3">
              <span className="role-badge">{session.role}</span>
              <button className="btn btn-sm btn-outline-secondary" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="container app-content py-4 py-lg-5">
        {!session ? (
          <LoginForm
            credentials={credentials}
            error={loginError}
            notice={loginNotice}
            loading={loggingIn}
            usernameRef={usernameInputRef}
            onCredentialsChange={handleCredentialsChange}
            onSubmit={handleLogin}
          />
        ) : (
          <CatalogResults
            session={session}
            query={query}
            category={category}
            page={page}
            searchResult={searchResult}
            searchLoading={searchLoading}
            isDebouncing={query !== debouncedQuery}
            searchError={searchError}
            actionError={actionError}
            actionNotice={actionNotice}
            hidingId={hidingId}
            queryInputRef={searchInputRef}
            onQueryChange={handleQueryChange}
            onCategoryChange={handleCategoryChange}
            onPageChange={changePage}
            onHide={hideProduct}
          />
        )}
      </div>
    </main>
  );
}
