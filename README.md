# Email Campaign Manager

## Features

- **Template Management**: Create, edit, and manage email templates with variable substitution
- **Contact Management**: Add individual contacts or bulk import via CSV/text
- **Campaign Creation**: Create campaigns by selecting templates and contacts
- **Bulk Email Sending**: Send emails to multiple recipients using SMTP (Outlook/Gmail/custom SMTP)
- **Tracking Dashboard**: View campaign statistics, open rates, click rates, and email status

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Database**: NeonDB (PostgreSQL)
- **Email Service**: SMTP (Outlook/Gmail/any SMTP server)
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up NeonDB

1. Create a new project at [neon.tech](https://neon.tech)
2. Go to SQL Editor and run the schema from `supabase/schema.sql` (the schema file is compatible with any PostgreSQL database)
3. Copy your connection string from the project dashboard

### 3. Set Up Email SMTP (Outlook/Gmail)

#### Option A: Outlook (Recommended)

1. **Enable Two-Factor Authentication** on your Microsoft Account:
   - Go to [Microsoft Account Security](https://account.microsoft.com/security)
   - Enable Two-step verification

2. **Generate an App Password**:
   - Under "Advanced security options", find "App passwords"
   - Create a new app password
   - **Copy the 16-character password** (remove dashes when using it)

3. **Note Outlook Limits**:
   - Free Outlook.com: 300 emails per day
   - Microsoft 365: Up to 10,000 emails per day

📖 **See [OUTLOOK_SMTP_SETUP.md](./OUTLOOK_SMTP_SETUP.md) for detailed setup instructions**

#### Option B: Gmail

1. **Enable 2-Step Verification** on your Google Account
2. **Generate an App Password** from [Google App Passwords](https://myaccount.google.com/apppasswords)
3. **Note Gmail Limits**: 500 emails/day (free), 2,000/day (Workspace)

📖 **See [GMAIL_SMTP_SETUP.md](./GMAIL_SMTP_SETUP.md) for detailed setup instructions**

### 4. Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
# NeonDB PostgreSQL Configuration
DATABASE_URL=your_neondb_connection_string

# SMTP Configuration (Outlook)
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_EMAIL=your-email@outlook.com
SMTP_USER=your-email@outlook.com
SMTP_PASSWORD=your-16-character-app-password
SMTP_FROM_NAME=Your Name

# For Gmail, use:
# SMTP_HOST=smtp.gmail.com
# SMTP_EMAIL=your-email@gmail.com

# Your app URL for unsubscribe links
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

**For other SMTP providers**, update the SMTP settings:
- **Outlook/Hotmail**: `smtp-mail.outlook.com`, port `587`
- **Yahoo**: `smtp.mail.yahoo.com`, port `587`
- **Custom SMTP**: Use your provider's SMTP settings

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Schema

The application uses the following tables:

- **templates**: Email templates with subject and HTML body
- **contacts**: Email contacts with status tracking
- **campaigns**: Campaign definitions linking templates and contacts
- **campaign_contacts**: Junction table for campaign-contact relationships
- **email_tracking**: Tracks email delivery, opens, clicks, and bounces

## Usage

### Creating Templates

1. Navigate to Templates
2. Click "Create Template"
3. Enter template name, subject line, and HTML body
4. Use variables: `{{first_name}}`, `{{last_name}}`, `{{email}}`

### Adding Contacts

**Single Contact:**
1. Navigate to Contacts
2. Click "Add Contact"
3. Enter email and optional name fields

**Bulk Import:**
1. Navigate to Contacts
2. Click "Import Contacts"
3. Enter contacts in CSV format: `email,first_name,last_name` (one per line)

### Creating Campaigns

1. Navigate to Campaigns
2. Click "Create Campaign"
3. Enter campaign name
4. Select a template
5. Select contacts to include
6. Click "Create Campaign"

### Sending Campaigns

1. Navigate to Campaigns
2. Click "Send" on a draft campaign
3. Confirm the action
4. Monitor progress in the campaign detail page

### Viewing Statistics

- Dashboard shows overall statistics
- Campaign detail pages show per-campaign metrics
- Email tracking table shows individual email status

## Template Variables

Templates support the following variables that are automatically replaced:

- `{{first_name}}` - Contact's first name
- `{{last_name}}` - Contact's last name
- `{{email}}` - Contact's email address

## API Routes

- `GET /api/templates` - List all templates
- `POST /api/templates` - Create a template
- `GET /api/templates/[id]` - Get a template
- `PUT /api/templates/[id]` - Update a template
- `DELETE /api/templates/[id]` - Delete a template
- `GET /api/contacts` - List all contacts
- `POST /api/contacts` - Create contact(s)
- `GET /api/campaigns` - List all campaigns
- `POST /api/campaigns` - Create a campaign
- `POST /api/campaigns/[id]/send` - Send a campaign
- `GET /api/tracking` - Get email tracking data
- `GET /api/stats` - Get dashboard statistics

## Notes

- **SMTP Rate Limits**:
  - Outlook.com (free): 300 emails per day
  - Microsoft 365: Up to 10,000 emails per day
  - Gmail (free): 500 emails per day
  - Google Workspace: 2,000 emails per day
- **App Password Required**: Both Outlook and Gmail require an App Password (not your regular password) for SMTP authentication.
- **Deliverability**: Using free email accounts (Outlook.com, Gmail) for bulk emails may result in lower deliverability. For better results, consider:
  - Using a custom domain email with SMTP (via Microsoft 365 or Google Workspace)
  - Using a professional email service like SendGrid, Mailgun, or AWS SES
- **Rate Limiting**: The application includes a 200ms delay between emails to avoid rate limiting.
- **Email Tracking**: Basic tracking (sent/failed) is included. Advanced tracking (opens/clicks) would require additional setup.
- The database connection uses a connection pool for efficient query execution.

## Troubleshooting

### "Invalid login" or "Authentication failed"
- Make sure you're using an **App Password**, not your regular email password
- For Outlook: Verify Two-Factor Authentication is enabled on your Microsoft Account
- For Gmail: Verify 2-Step Verification is enabled on your Google Account
- Double-check the App Password is copied correctly (16 characters, no spaces or dashes)
- Try generating a new App Password

### "Connection timeout" or "Connection refused"
- Check your firewall/antivirus isn't blocking SMTP connections
- Verify SMTP_HOST and SMTP_PORT are correct
- For Outlook: Use `smtp-mail.outlook.com` port 587
- For Gmail: Use `smtp.gmail.com` port 587 with SMTP_SECURE=false
- Restart your development server after changing `.env.local`

### Emails going to spam
- See `EMAIL_DELIVERABILITY_GUIDE.md` for tips on improving deliverability
- Using free email accounts (Outlook.com, Gmail) will have lower deliverability than professional services
- Consider using a custom domain email (Microsoft 365 or Google Workspace)

## License

MIT
