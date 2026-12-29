export default function LoginForm({
  credentials,
  error,
  notice,
  loading,
  usernameRef,
  onCredentialsChange,
  onSubmit
}) {
  return (
    <section className="auth-card card border-0 shadow-sm mx-auto" aria-labelledby="sign-in-title">
      <div className="card-body p-4 p-md-5">
        <p className="eyebrow mb-2">SEARCHHUB CATALOG</p>
        <h1 id="sign-in-title" className="h3 mb-2">Sign in to continue</h1>
        <p className="text-secondary mb-4">Use your catalog account to search products.</p>

        {notice && <div className="alert alert-info" role="status">{notice}</div>}
        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        <form onSubmit={onSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="username">Username</label>
            <input
              ref={usernameRef}
              className="form-control"
              id="username"
              name="username"
              autoComplete="username"
              value={credentials.username}
              onChange={(event) => onCredentialsChange('username', event.target.value)}
              required
            />
          </div>
          <div className="mb-4">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              className="form-control"
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={credentials.password}
              onChange={(event) => onCredentialsChange('password', event.target.value)}
              required
            />
          </div>
          <button className="btn btn-primary w-100" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
          {loading && <p className="small text-secondary mt-3 mb-0" role="status">Authenticating…</p>}
        </form>
      </div>
    </section>
  );
}
