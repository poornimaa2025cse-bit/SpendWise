import { useState } from 'react';
import { errorMessage } from '../api/client.js';
import { runRules } from '../utils/validate.js';

export function useForm(initial, rules) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setValue = (field, value) => {
    setValues((v) => ({ ...v, [field]: value }));
    setErrors((e) => ({ ...e, [field]: '' }));
  };
  const bind = (field) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (e) => setValue(field, e.target.value),
  });

  const handleSubmit = (action) => async (event) => {
    event.preventDefault();
    if (submitting) return;
    const found = runRules(values, rules);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      await action(values);
    } catch (error) {
      setErrors(error.response?.data?.errors || {});
      setFormError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, setValue, bind, errors, formError, submitting, handleSubmit };
}
