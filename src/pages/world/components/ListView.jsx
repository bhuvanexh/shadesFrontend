import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useFeed } from '../../../api/feed';
import { openProfileDrawer } from '../../../redux/slices/uiSlice';
import UserCard from '../../../components/data-display/UserCard';
import SearchInput from '../../../components/inputs/SearchInput';
import TextInput from '../../../components/inputs/TextInput';
import SecondaryButton from '../../../components/buttons/SecondaryButton';
import Loader from '../../../components/feedback/Loader';
import EmptyState from '../../../components/feedback/EmptyState';
import ErrorState from '../../../components/feedback/ErrorState';
import useDebounce from '../../../hooks/useDebounce';

const ListView = ({ shade }) => {
  const dispatch = useDispatch();
  const [country, setCountry] = useState('');
  const [search, setSearch] = useState('');
  const dCountry = useDebounce(country, 300);
  const dSearch = useDebounce(search, 300);

  const query = useFeed({
    shade,
    country: dCountry || undefined,
    search: dSearch || undefined,
  });

  const items = (query.data?.pages || []).flatMap((p) => p.items || []);

  return (
    <div className="max-w-2xl mx-auto px-4 pt-24 pb-12 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search the active shade"
        />
        <TextInput
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          placeholder="Filter by country (e.g. India)"
        />
      </div>

      {query.isLoading && (
        <div className="py-16 flex justify-center">
          <Loader />
        </div>
      )}
      {query.isError && <ErrorState onRetry={query.refetch} />}
      {!query.isLoading && !query.isError && items.length === 0 && (
        <EmptyState title="Nothing here yet" description="Try a different filter, or come back when more people fill this shade." />
      )}

      <ul className="space-y-2">
        {items.map((entry) => (
          <li key={entry.user?._id || entry.user?.username}>
            <UserCard
              user={entry.user}
              preview={(entry.labelPool || []).slice(0, 3).join(' · ')}
              onClick={() =>
                dispatch(
                  openProfileDrawer({
                    username: entry.user?.username,
                    userId: entry.user?._id,
                  }),
                )
              }
            />
          </li>
        ))}
      </ul>

      {query.hasNextPage && (
        <div className="flex justify-center pt-2">
          <SecondaryButton
            onClick={() => query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </SecondaryButton>
        </div>
      )}
    </div>
  );
};

export default ListView;
