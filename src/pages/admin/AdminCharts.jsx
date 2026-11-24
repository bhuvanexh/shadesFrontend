import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi, errorText } from '../../api/admin';
import AdminState from './AdminState';

// "Delhi's shade" charts (spec §11.3): weekly images for Instagram. The server only charts items
// listed by at least 3 people, and areas with at least 3 people.

const KINDS = [
  ['top', 'Top items'],
  ['rare', 'Rarest items'],
  ['new', 'New dots this week'],
];

const AdminCharts = () => {
  const options = useQuery({
    queryKey: ['admin', 'chart-options'],
    queryFn: adminApi.chartOptions,
  });
  const [kind, setKind] = useState('top');
  const [shade, setShade] = useState('music');
  const [list, setList] = useState('');
  const [area, setArea] = useState('');
  const [image, setImage] = useState({ url: null, error: null, loading: false });

  const shadeInfo = options.data?.shades.find((s) => s.id === shade);
  const params = kind === 'new' ? {} : { shade, ...(list && { list }), ...(area && { area }) };
  const key = JSON.stringify([kind, params]);

  useEffect(() => {
    if (!options.data) return undefined;
    let url = null;
    let alive = true;
    setImage((s) => ({ ...s, loading: true, error: null }));
    adminApi
      .chart(kind, params)
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setImage({ url, error: null, loading: false });
      })
      .catch(async (err) => {
        if (!alive) return;
        // The error body arrives as a Blob because of responseType: 'blob'.
        let message = 'Couldn’t draw this chart.';
        try {
          message = JSON.parse(await err.response.data.text()).message || message;
        } catch {
          message = errorText(err, message);
        }
        setImage({ url: null, error: message, loading: false });
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key covers kind and params
  }, [key, options.data]);

  const filename = `delhis-shade-${kind}${kind === 'new' ? '' : `-${shade}${list ? `-${list}` : ''}${area ? `-${area.replace(/\s+/g, '-').toLowerCase()}` : ''}`}.png`;

  return (
    <section className="admin-card admin-wide" aria-labelledby="charts-title">
      <p className="admin-kicker">INSTAGRAM</p>
      <h2 id="charts-title">Delhi’s shade</h2>
      <p>
        Weekly chart images (1080 × 1350). Only items listed by at least{' '}
        {options.data?.minPeople || 3} people appear, so nobody is singled out.
      </p>
      <AdminState query={options} rows={2}>
        <div className="admin-filters">
          <label>
            Chart
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {KINDS.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {kind !== 'new' && (
            <>
              <label>
                Shade
                <select
                  value={shade}
                  onChange={(e) => {
                    setShade(e.target.value);
                    setList('');
                    setArea('');
                  }}
                >
                  {options.data?.shades.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.people})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                List
                <select value={list} onChange={(e) => setList(e.target.value)}>
                  <option value="">Everything</option>
                  {shadeInfo?.kinds.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Area
                <select value={area} onChange={(e) => setArea(e.target.value)}>
                  <option value="">All of Delhi NCR</option>
                  {shadeInfo?.areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        {kind !== 'new' && shadeInfo && !shadeInfo.areas.length && (
          <p className="admin-note">No area has 3 people in this shade yet.</p>
        )}
        <div className="admin-chart" aria-busy={image.loading}>
          {image.error ? (
            <p className="admin-error" role="alert">
              {image.error}
            </p>
          ) : image.url ? (
            <img src={image.url} alt={`Chart: ${KINDS.find(([id]) => id === kind)[1]}`} />
          ) : (
            <div
              className="admin-skeleton admin-chart-skeleton"
              role="status"
              aria-label="Drawing chart"
            >
              <span />
            </div>
          )}
        </div>
        {image.url && (
          <a className="admin-download" href={image.url} download={filename}>
            Download PNG
          </a>
        )}
      </AdminState>
    </section>
  );
};

export default AdminCharts;
