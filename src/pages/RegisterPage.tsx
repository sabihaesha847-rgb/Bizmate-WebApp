import {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {useWorkspace} from '../hooks/useWorkspace';
import {registerSchema} from '../utils/validation';

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const {signUp} = useWorkspace();
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: {errors, isSubmitting},
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      businessName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    setConfirmationMsg(null);
    try {
      const result = await signUp(
        values.fullName,
        values.businessName,
        values.email,
        values.password,
      );
      if (result.needsEmailConfirmation) {
        setConfirmationMsg(
          `We sent a confirmation link to ${values.email}. Verify your email and then sign in.`,
        );
        return;
      }
      navigate('/dashboard');
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  return (
    <div className="bg-card-bg border border-default-border rounded-xl p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-[24px] font-bold tracking-tight text-primary-text">
          Create your account
        </h2>
        <p className="text-[14px] text-secondary-text">
          Set up your business workspace in under a minute.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <FormField label="Full Name" error={errors.fullName?.message}>
          <input
            type="text"
            placeholder="e.g., Sabiha"
            className={INPUT_CLASS}
            {...register('fullName')}
          />
        </FormField>

        <FormField label="Business Name" error={errors.businessName?.message}>
          <input
            type="text"
            placeholder="e.g., Dhaka Tech & Mart"
            className={INPUT_CLASS}
            {...register('businessName')}
          />
        </FormField>

        <FormField label="Business Email" error={errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            placeholder="owner@business.com.bd"
            className={INPUT_CLASS}
            {...register('email')}
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Password" error={errors.password?.message}>
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Min 6 chars"
              className={INPUT_CLASS}
              {...register('password')}
            />
          </FormField>
          <FormField label="Confirm Password" error={errors.confirmPassword?.message}>
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Repeat password"
              className={INPUT_CLASS}
              {...register('confirmPassword')}
            />
          </FormField>
        </div>

        {serverError && (
          <p role="alert" className="text-[13px] font-medium text-danger">
            {serverError}
          </p>
        )}

        {confirmationMsg && (
          <p
            role="status"
            className="text-[13px] font-medium text-light-on-primary-container bg-light-blue-surface border border-light-blue-border rounded-lg px-3.5 py-2.5"
          >
            {confirmationMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-lg bg-light-primary text-white hover:bg-secondary-blue disabled:opacity-60 text-[14px] font-semibold transition-colors mt-1"
        >
          {isSubmitting ? 'Creating workspace...' : 'Create Account'}
        </button>
      </form>

      <p className="text-[13px] text-secondary-text text-center pt-2 border-t border-default-border">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-light-on-primary-container hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
