import { MessageCircle, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { shareWords, whatsAppUrl } from '../../api/share';

/** Share (or copy) some words with their link, and a button straight into WhatsApp. */
const ShareRow = ({ text, label = 'Share' }) => (
  <div className="pl-actions">
    <button
      type="button"
      className="pl-btn is-main is-grow"
      onClick={async () => {
        const how = await shareWords(text).catch(() => 'failed');
        if (how === 'copied') toast.success('Copied');
        if (how === 'failed') toast.error('Couldn’t copy. Try WhatsApp.');
      }}
    >
      <Share2 size={17} aria-hidden="true" /> {label}
    </button>
    <a className="pl-btn" href={whatsAppUrl(text)} target="_blank" rel="noreferrer">
      <MessageCircle size={17} aria-hidden="true" /> WhatsApp
    </a>
  </div>
);

export default ShareRow;
