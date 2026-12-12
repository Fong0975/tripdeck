import { FIELD_LIMITS } from '@tripdeck/shared';

import FormField from '@/components/ui/FormField';
import { INPUT_CLS, TEXTAREA_CLS } from '@/components/ui/formStyles';

import type { TripFormValues } from './validateTripForm';

interface Props {
  values: TripFormValues;
  /** Receives every field's change event; each input carries its field `name`. */
  onChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => void;
}

/** The title / destination / date range / notes fields of the add & edit trip forms. */
export default function TripFormFields({ values, onChange }: Props) {
  return (
    <>
      <FormField label='旅程名稱 *'>
        {id => (
          <input
            id={id}
            name='title'
            value={values.title}
            onChange={onChange}
            maxLength={FIELD_LIMITS.name}
            placeholder='例：東京五日遊'
            className={INPUT_CLS}
          />
        )}
      </FormField>

      <FormField label='目的地'>
        {id => (
          <input
            id={id}
            name='destination'
            value={values.destination}
            onChange={onChange}
            maxLength={FIELD_LIMITS.name}
            placeholder='例：日本東京'
            className={INPUT_CLS}
          />
        )}
      </FormField>

      <div className='grid grid-cols-2 gap-3'>
        <FormField label='開始日期 *'>
          {id => (
            <input
              id={id}
              type='date'
              name='startDate'
              value={values.startDate}
              onChange={onChange}
              className={INPUT_CLS}
            />
          )}
        </FormField>
        <FormField label='結束日期 *'>
          {id => (
            <input
              id={id}
              type='date'
              name='endDate'
              value={values.endDate}
              onChange={onChange}
              min={values.startDate}
              className={INPUT_CLS}
            />
          )}
        </FormField>
      </div>

      <FormField label='備註'>
        {id => (
          <textarea
            id={id}
            name='description'
            value={values.description}
            onChange={onChange}
            placeholder='旅程相關備註...'
            rows={3}
            className={TEXTAREA_CLS}
          />
        )}
      </FormField>
    </>
  );
}
