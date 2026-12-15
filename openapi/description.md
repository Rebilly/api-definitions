# Introduction
[comment]: <> (x-product-description-placeholder)
The Rebilly API is built on HTTP and is RESTful.
It has predictable resource URLs and returns HTTP response codes to indicate errors.
It also accepts and returns JSON in the HTTP body.
Requests to `GET` endpoints must not carry a body.
Send parameters in the query string.
A `GET` request that carries a body may be rejected with a `403` error.
Use your favorite HTTP/REST library in your programming language when using this API,
or use one of the Rebilly SDKs,
which are available in [PHP](https://github.com/Rebilly/rebilly-php) and [JavaScript](https://www.npmjs.com/package/rebilly-js-sdk).

Every action in the [Rebilly UI](https://app.rebilly.com) is supported by an API which is documented and available for use, so that you may automate any necessary workflows or processes.
This API reference documentation contains the most commonly integrated resources.

# Base URL

Each environment has its own base URL.
The organization ID is part of the path.

| Environment | Base URL |
| --- | --- |
| Sandbox | `https://api-sandbox.rebilly.com/organizations/{organizationId}` |
| Live | `https://api.rebilly.com/organizations/{organizationId}` |

The sandbox and live environments do not share data, API keys, or configuration.
For more information, see [Environments](/docs/tutorials/environments/).

To obtain your organization ID, see [Obtain your organization ID and website ID](/docs/settings/organizations-and-websites/#obtain-your-organization-id-and-website-id).

# Authentication

Rebilly offers four forms of authentication: secret key, publishable key, JSON Web Tokens, and public signature key.

- Secret API key: Use to make requests from the server side.
  Send the key in the `REB-APIKEY` header.
  Sandbox keys start with `sk_sandbox_` and live keys start with `sk_live_`.
  To obtain a key, see [Obtain a secret key](/docs/dev-docs/api-keys/#obtain-a-secret-key).
  Never share these keys.
  Keep them guarded and secure.
- Publishable API key: Use in your client-side code to tokenize payment information.
- JWT: Use to make short-life tokens that expire after a set period of time.

## Manage API keys

To create or manage API keys, select one of the following:

- Use the Rebilly UI: see [Manage API keys](https://www.rebilly.com/docs/dev-docs/api-keys/#manage-api-keys)
- Use the Rebilly API: see the [API key operations](https://www.rebilly.com/catalog/all/api-keys).

For more information on API keys, see [API keys](https://www.rebilly.com/docs/concepts-and-features/concept/api-keys).

# Errors
Rebilly follows the error response format proposed in [RFC 9457](https://tools.ietf.org/html/rfc9457), which is also known as Problem Details for HTTP APIs.
As with any API responses, your client must be prepared to gracefully handle additional members of the response.

# SDKs

Rebilly provides a JavaScript SDK and a PHP SDK to help interact with the Rebilly API.
However, no SDK is required to use the API.

Rebilly also provides [FramePay](https://www.rebilly.com/docs/developer-docs/framepay/),
a client-side iFrame-based solution, to help create payment tokens while minimizing PCI DSS compliance burdens
and maximizing your customization ability.
[FramePay](https://www.rebilly.com/docs/developer-docs/framepay/) interacts with the [payment tokens creation operation](https://www.rebilly.com/catalog/all/payment-tokens/posttoken).

## JavaScript SDK

For installation and usage instructions, see [SDKs](https://www.rebilly.com/docs/dev-docs/sdks/).
All JavaScript SDK code examples are included in the API reference documentation.

## PHP SDK

For installation and usage instructions, see [SDKs](https://www.rebilly.com/docs/dev-docs/sdks/).
All SDK code examples are included in the API reference documentation.
To use them, you must configure the `$client` as follows:

```php
$client = new Rebilly\Client([
    'apiKey' => 'YourApiKeyHere',
    'baseUrl' => 'https://api.rebilly.com',
]);
```

# Get started

The full [Rebilly API](https://www.rebilly.com/catalog/all/) has over 500 operations.
This is likely more than you may need to implement your use cases.
If you would like to implement a particular use case,
[contact Rebilly](https://www.rebilly.com/support/) for guidance and feedback on the best API operations to use for the task.

To integrate Rebilly, and learn about related resources and concepts,
see [Get started](https://www.rebilly.com/docs/dev-docs#get-started).

To create and manage API keys, see [API keys](https://www.rebilly.com/docs/dev-docs/api-keys/).

## Send your first request

This cURL request lists the five most recent customers in your sandbox organization.

1. In a terminal, paste the following command:

    ```bash
    curl 'https://api-sandbox.rebilly.com/organizations/your_organization_id/customers?limit=5&sort=-createdTime' \
      -H 'REB-APIKEY: your_secret_API_key'
    ```

1. Replace `your_organization_id` with your organization ID.
   For more information, see [Obtain your organization ID and website ID](/docs/settings/organizations-and-websites/#obtain-your-organization-id-and-website-id).
1. Replace `your_secret_API_key` with a sandbox secret key.
   For more information, see [Obtain a secret key](/docs/dev-docs/api-keys/#obtain-a-secret-key).
1. Run the command.

In the response, a `200` status code indicates a successful request.
The response body contains a JSON array of customers.
An empty array means the request succeeded and the organization has no customers yet.

List operations accept `limit`, `offset`, `filter`, and `sort` query parameters.
For more information on filters, see [Search filters](/docs/dev-docs/search-filters/).

To try operations in the browser, use the interactive examples in [Set up your environment](/docs/dev-docs/set-up-environment/#add-data-to-your-rebilly-environment).

# Rate limits

Rate limits apply to the organization.
The limits of a secret API key also apply to requests made with that key,
separately in each organization where the key is used.
A secret API key has one limit for all read requests, a lower limit for list and report requests,
and a limit for requests that start a data export.
Requests authenticated with a signature made from a secret API key have these limits for each client IP address.

A list or report request made with a secret API key is counted as one request for each 100 items in `limit`.
The maximum is 10 requests, for a `limit` of 1000.

API responses for rate-limited operations include `Rate-Limit-Limit` and `Rate-Limit-Remaining`.
`Rate-Limit-Limit` is the maximum number of requests available at one time.
`Rate-Limit-Remaining` is the number of requests still available.
When more than one limit applies to a request, these headers describe the limit with the fewest requests remaining,
so `Rate-Limit-Limit` can change from one request to the next.

A request over a limit returns a `429 Too Many Requests` error, and the response headers describe the limit that is exceeded.
The response includes `Retry-After` and `Rate-Limit-Retry-After`.
Both values are the number of seconds to wait before retrying.
