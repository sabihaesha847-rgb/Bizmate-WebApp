import {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {FormField, INPUT_CLASS} from '../components/FormField';
import {useWorkspace} from '../hooks/useWorkspace';
import {loginSchema} from '../utils/validation';

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const {signIn} = useWorkspace();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: {errors, isSubmitting},
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'demo@example.com',
      password: 'demo-only-123',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await signIn(values.email, values.password);
      navigate('/dashboard');
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  return (
    <div className="bg-card-bg border border-default-border rounded-xl p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-[24px] font-bold tracking-tight text-primary-text">Sign in</h2>
        <p className="text-[14px] text-secondary-text">
          Access your BizMate business control workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <FormField label="Email Address" error={errors.email?.message}>
          <input
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            className={INPUT_CLASS}
            {...register('email')}
          />
        </FormField>

        <FormField label="Password" error={errors.password?.message}>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Enter password"
            className={INPUT_CLASS}
            {...register('password')}
          />
        </FormField>

        {serverError && (
          <p role="alert" className="text-[13px] font-medium text-danger">
            {serverError}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-lg bg-light-primary text-white hover:bg-secondary-blue disabled:opacity-60 text-[14px] font-semibold transition-colors mt-1"
        >
          {isSubmitting ? 'Signing in...' : 'Sign in to Dashboard'}
        </button>
      </form>

      <div className="pt-4 border-t border-default-border flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            setValue('email', 'demo@example.com');
            setValue('password', 'demo-only-123');
          }}
          className="h-9 rounded-lg bg-secondary-bg border border-light-blue-border text-[12px] font-semibold text-light-on-primary-container hover:bg-light-blue-surface transition-colors"
        >
          Use sample demo login
        </button>

        <p className="text-[12px] text-muted-text text-center">
          Sample demo login: demo@example.com / demo-only-123
        </p>

        <p className="text-[13px] text-secondary-text text-center">
          New to BizMate?{' '}
          <Link to="/register" className="font-semibold text-light-on-primary-container hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
