# CloudDesk

A serverless support ticketing system on AWS. Users sign up, raise tickets and follow their progress. Admins triage every ticket and move it through a controlled status workflow.


**Live demo:** https://dy7x64u9e7mhd.cloudfront.net
**Admin access:** available on request (the `admin` and `demo-admin` groups are assigned manually in Cognito).

![My tickets with the ticket detail panel open](docs/screenshots/my-tickets.png)

![All tickets, the admin view](docs/screenshots/all-tickets.png)

## Features

**For users**
- Self sign-up with email verification, sign in, and password reset
- Create tickets with a title, description, category and priority
- Searchable, filterable and sortable list of your own tickets
- Ticket detail panel with a status history timeline showing how long the ticket spent in each status
- Close your own ticket while it is Open or Resolved, from its row menu or the detail panel, after a confirmation
- Sign out from the sidebar or the account menu, after a confirmation

**For admins**
- View every ticket, filter by status and page through results
- Move tickets through the workflow, from a row's menu or the detail panel. The menu offers only the transitions the backend allows
- Change the status of your own tickets from My tickets too (row menu or detail panel)
- Real admins see who raised each ticket and who made each status change
- Demo admins have the same admin navigation and actions, but requester and status-history email addresses are masked

**Status workflow**

| From | Can move to |
|---|---|
| Open | In progress, Closed |
| In progress | Resolved, Open |
| Resolved | Closed, In progress |
| Closed | none |

Admins follow this table. The person who raised a ticket can also close it themselves while it is Open or Resolved, but not while someone is working on it (In progress).

## Architecture

```mermaid
flowchart LR
  U["Browser (React SPA)"] -->|HTTPS| CF[CloudFront]
  CF --> S3[("S3 bucket, private")]
  U -->|"SRP sign in"| COG[Cognito user pool]
  U -->|"Bearer ID token"| APIGW[API Gateway HTTP API]
  APIGW -->|"JWT authorizer"| COG
  APIGW --> L["Lambda (ASP.NET Core, .NET 10)"]
  L --> DDB[(DynamoDB)]
```

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Amplify Auth, react-hook-form, zod, Radix UI |
| Hosting | S3 (private) behind CloudFront with Origin Access Control and SPA fallback |
| API | ASP.NET Core Web API (.NET 10) on AWS Lambda behind an API Gateway HTTP API |
| Auth | Amazon Cognito user pool (email as username, `admin` and `demo-admin` groups), JWT authorizer on every route |
| Data | DynamoDB with two global secondary indexes (`UserIdIndex`, `StatusIndex`) |
| Infrastructure | AWS SAM / CloudFormation |
| CI/CD | GitHub Actions with OIDC (no stored AWS keys) |

### Design decisions

- **Auth is checked at the edge.** API Gateway validates the Cognito JWT before the Lambda runs. The app then only reads claims (`sub`, `email`, `cognito:groups`) and applies an `Admin` policy.
- **Demo admins get reduced email visibility.** Members of `demo-admin` (but not `admin`) receive masked requester and status-history emails from the admin ticket endpoints. The frontend's existing `isAdmin` response is unchanged.
- **ID token, not access token.** The ID token carries the `email` claim, which the API stores on tickets and status changes so admins see people, not opaque IDs.
- **Ownership failures return 404, not 403.** A user cannot learn whether someone else's ticket exists.
- **One source of truth for workflow rules.** The API returns `allowedTransitions` and `requesterCanClose` on every ticket. The frontend never duplicates the rules, and the backend still answers 409 on an invalid move.
- **Consistent errors.** Domain exceptions map to ProblemDetails responses (400, 404, 409), and validation errors list the offending fields.
- **CORS handled by API Gateway.** Routes are explicit (GET, POST, PATCH), so preflight requests are answered before the authorizer and never see a 401.
- **Token-based pagination.** The admin list uses DynamoDB's `LastEvaluatedKey` as an opaque page token, so the UI offers Previous and Next rather than page numbers.

## API

All routes require `Authorization: Bearer <ID token>`.

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/api/me` | any user | Current user id, email, groups, admin flag |
| POST | `/api/tickets` | any user | Create a ticket |
| GET | `/api/tickets` | any user | List my tickets |
| GET | `/api/tickets/{id}` | owner | Get one of my tickets |
| POST | `/api/tickets/{id}/close` | owner | Close my ticket (409 unless it is Open or Resolved) |
| GET | `/api/admin/tickets` | admin | List all tickets (`status`, `limit`, `nextToken`) |
| GET | `/api/admin/tickets/{id}` | admin | Get any ticket |
| PATCH | `/api/admin/tickets/{id}/status` | admin | Change status (409 if the move is not allowed) |

## Repository layout

```
backend/CloudDesk.Api/      ASP.NET Core API
backend/CloudDesk.Tests/    xUnit unit and integration tests
frontend/                   React app
infrastructure/template.yaml        Application stack (API, Cognito, DynamoDB, hosting)
infrastructure/github-oidc.yaml     Deploy role for GitHub Actions
.github/workflows/ci.yml            Test and deploy pipeline
```

## Testing

```bash
dotnet test backend/CloudDesk.Tests
```

The tests are a mix of unit and integration tests:
- Unit tests check the workflow rules and the ticket service, including who may close a ticket and when.
- Integration tests boot the real API in memory with `WebApplicationFactory`, swap DynamoDB for an in-memory repository, and inject fake users. They cover authentication, the admin policy, ownership rules, validation, workflow transitions, error mapping, and real-versus-demo admin email visibility.

The frontend is checked with `npm run typecheck` and a production build on every push.

## Running the frontend locally

The frontend talks to the deployed API, so you need a deployed stack first.

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` from the application stack's outputs:

| Variable | Stack output |
|---|---|
| `VITE_API_URL` | `ApiUrl` |
| `VITE_AWS_REGION` | `eu-west-1` (already set) |
| `VITE_COGNITO_USER_POOL_ID` | `UserPoolId` |
| `VITE_COGNITO_CLIENT_ID` | `UserPoolClientId` |

Print the outputs with:

```bash
aws cloudformation describe-stacks --stack-name clouddesk-dev --region eu-west-1 \
  --query "Stacks[0].Outputs" --output table
```

The dev server must run on http://localhost:5173, the only local origin the API allows.

**Preview without AWS.** `npm run dev` also serves preview routes that use sample data and a fake API, so screens can be reviewed without signing in. These routes are left out of production builds.
- `/_shell`: My tickets, signed in as an admin. Add `?demo=user` for a regular user, `?demo=empty` for the empty state, or `?demo=create` to open the create dialog.
- `/_shell/admin`: All tickets. Add `?demo=conflict` to make every status change fail with a 409.
- `/_ui`: the UI components.

## Deployment

**One-time setup**
1. Create the GitHub OIDC provider in the AWS account, then deploy the role stack:
   ```bash
   aws cloudformation deploy --template-file infrastructure/github-oidc.yaml \
     --stack-name clouddesk-github-oidc --capabilities CAPABILITY_NAMED_IAM \
     --parameter-overrides GitHubRepo=oseitutuotk/CloudDesk --region eu-west-1
   ```
2. Add the role ARN as a repository variable named `AWS_ROLE_ARN`.
3. Deploy the application stack once with `sam build && sam deploy --guided` from `infrastructure/`.

**Every push to `main`** runs the pipeline:
1. Backend tests, frontend typecheck and build (also on pull requests)
2. `sam build` and `sam deploy`
3. Frontend build using the stack outputs, upload to S3 with long cache headers for hashed assets, CloudFront invalidation
4. Smoke test: the site returns 200 and the API rejects an unauthenticated call with 401

GitHub proves its identity to AWS with a short-lived OIDC token. The role trusts only this repository's `main` branch.

## Cognito admin and demo-admin accounts

The application stack creates both Cognito groups:

- `admin`: full admin access.
- `demo-admin`: admin access with requester and status-history email addresses masked in API responses.

To grant real admin access, add the user to `admin` in the Cognito console.

For a separate public/demo account:

1. The `demo-admin` group is included in `infrastructure/template.yaml`; deploy the stack to create it.
2. Sign up on the live site with the dedicated demo email and verify the account.
3. In Cognito, open the user pool, select **Users**, choose the account, and use **Add user to group** to add it to `demo-admin`.
4. Sign out and sign in again so the new group appears in the ID token.

Group membership should be assigned manually for both account types. After changing groups, the user must sign in again to refresh its Cognito groups claim.

## Cost

Sized for a demo: Lambda and API Gateway are pay per request, DynamoDB is provisioned at 5 read and 5 write units per table and index, CloudFront uses the cheapest price class, the API is throttled (10 requests per second, bursts of 20), and logs expire after 14 days. At demo traffic this stays within or close to the AWS free tier. A monthly budget alert is configured on the account.

## Teardown

```bash
BUCKET=$(aws cloudformation describe-stacks --stack-name clouddesk-dev --region eu-west-1 \
  --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue" --output text)
aws s3 rm "s3://$BUCKET" --recursive
sam delete --stack-name clouddesk-dev --region eu-west-1
aws cloudformation delete-stack --stack-name clouddesk-github-oidc --region eu-west-1
```

The bucket must be emptied first because CloudFormation cannot delete a non-empty bucket.

## Known limitations and future work

- Without a status filter, the admin list reads the whole table in no fixed order. A third index keyed on creation time would give newest-first ordering.
- A last page that is exactly full still returns a page token, so the next page is empty.
- `GET /api/tickets` returns all of a user's tickets at once, and the frontend searches them in the browser. Fine at this scale, but it needs pagination for heavy users.
- The deploy role uses wildcard resources for some services. A production version would scope them to specific ARNs.
- Requesters are identified by email only. Display names would need a Cognito attribute and a backend change.
- Planned hardening: a custom domain with ACM, AWS WAF on CloudFront, and frontend component tests.
