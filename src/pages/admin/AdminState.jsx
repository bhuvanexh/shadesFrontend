import { errorText } from '../../api/admin';

/**
 * Loading, error and empty states for an admin list (Phase 9 polish): a skeleton while the first
 * load runs, the server's message with a retry on failure, and a plain line when there's nothing.
 * Renders `children` once there is data.
 */
const AdminState = ({ query, empty, isEmpty, rows = 4, children }) => {
  if (query.isLoading) {
    return (
      <div className="admin-skeleton" role="status" aria-label="Loading">
        {Array.from({ length: rows }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    );
  }
  if (query.isError && !query.data) {
    return (
      <div className="admin-error" role="alert">
        <p>{errorText(query.error, 'Couldn’t load this.')}</p>
        <button type="button" onClick={() => query.refetch()}>
          Try again
        </button>
      </div>
    );
  }
  if (isEmpty) return <p className="admin-empty">{empty}</p>;
  return children;
};

export default AdminState;
