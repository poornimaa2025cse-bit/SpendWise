import { useState } from 'react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { errorMessage } from '../../api/client.js';

export default function ConfirmDialog({ title, message, onConfirm, onClose, successMessage }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      toast.success(successMessage);
      onClose();
    } catch (error) {
      toast.error(errorMessage(error));
      setBusy(false);
    }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-navy-500">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" loading={busy} onClick={confirm}>Delete</Button>
      </div>
    </Modal>
  );
}
