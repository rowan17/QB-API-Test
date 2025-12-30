const OAuthClient = require('intuit-oauth');
const QuickBooks = require('node-quickbooks');
const express = require('express');
const app = express();

// CONFIGURATION: Fill these in from your Intuit Developer App
const config = {
    clientId: 'ABhzV1JCK30Jh9ngdH5SLobfBJZh85xPOTQzM7Uamx7Ro5yD4Q',
    clientSecret: 'D3hADEDVnNddatjfqlaK9LmLq6IVIxg93WvPQtUe',
    environment: 'sandbox', // Use 'production' for live data
    redirectUri: 'http://localhost:3000/callback'
};

const oauthClient = new OAuthClient({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    environment: config.environment,
    redirectUri: config.redirectUri
});

// Step 1: Start the auth flow
app.get('/auth', (req, res) => {
    const authUri = oauthClient.authorizeUri({
        scope: [OAuthClient.scopes.Accounting, OAuthClient.scopes.OpenId],
        state: 'testState',
    });
    res.redirect(authUri);
});

// Step 2: Handle the callback and Query Data
app.get('/callback', async (req, res) => {
    try {
        // Exchange the auth code for a token
        const authResponse = await oauthClient.createToken(req.url);
        const accessToken = authResponse.getJson().access_token;
        const realmId = oauthClient.getToken().realmId;

        // Initialize the QuickBooks SDK
        const qbo = new QuickBooks(
            config.clientId,
            config.clientSecret,
            accessToken,
            false, // no token secret for OAuth2
            realmId,
            config.environment === 'sandbox', // use sandbox?
            true, // enable debugging
            null,
            '2.0', // minor version
            authResponse.getJson().refresh_token
        );

        // Step 3: Run your Query (The "Native" version of your SQL)
        qbo.findCustomers({ limit: 5 }, (err, response) => {
            if (err) return res.send(err);

            // Send the clean JSON list of customers to the browser
            res.json(response.QueryResponse.Customer);
        });

    } catch (e) {
        console.error(e);
        res.send('Authentication Failed');
    }
});

app.listen(3000, () => {
    console.log('Server started. Go to http://localhost:3000/auth to test.');
});