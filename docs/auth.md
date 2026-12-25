# Sign-in

The demo `AuthService` (`core/auth.service.ts`) accepts any email and stores the user in localStorage.
Replace three things to use your backend:

1. **`login(email, password)`:** call your API, then `setUser({ id, name, email, role })`.
   Map your API's roles to `admin | editor | viewer`, or extend the `Role` type in `engine/core/types.ts`.
2. **Token:** add a `token` property to `AuthService`, keep the access token in memory (or an httpOnly cookie set by the server) and add it to
   requests with an interceptor:

   ```ts
   export const authInterceptor: HttpInterceptorFn = (req, next) => {
     const token = inject(AuthService).token;
     return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
   };
   // app.config.ts
   provideHttpClient(withInterceptors([authInterceptor]))
   ```
3. **Restore on reload:** load the current user in `provideAppInitializer(() => inject(AuthService).restore())`
   so refreshing the page keeps people signed in.

Guards (`signedInGuard`, the resource permission guard) keep working unchanged. Remember the browser can't
be trusted: check roles on the server too.
