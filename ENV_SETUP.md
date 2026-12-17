# Environment Variables Setup

Create a `.env.local` file in the root directory with these values:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://fdojxnluwuzsqeejslzo.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key: Supabase > Project Settings > API, never commit it>

# Resend Email Configuration
RESEND_API_KEY=<your-resend-key>
# Admin Configuration
ADMIN_EMAIL=info@taxiserviceksa.com
NEXT_PUBLIC_SITE_URL=https://taxiserviceksa.com
```

## Setup Instructions:

1. Copy the above content
2. Create `.env.local` file in `d:\taxiksa\`
3. Paste the content
4. Save the file
5. Restart the dev server

## Next Steps:

After creating `.env.local`, I will:
- Install required packages (Supabase client, Resend)
- Create Supabase database table
- Build 3-step booking form
- Setup email notifications
- Create admin dashboard

