<?php
// qb-proxy.php

// 1. Allow your Vue app to access this script (CORS)
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");

// 2. CONFIGURATION (Paste your keys here)
// Note: In a real app, you would fetch these from a database
$accessToken = "eyJhbGciOiJkaXIiLCJlbmMiOiJBMTI4Q0JDLUhTMjU2IiwieC5vcmciOiJIMCJ9..kmPaIbcx-xlIDss9FLr_Mg.4U4RQo_-HU0uQz2eMLyBT0ZhNohtbuuYLgyHl6r2-Mgk9XxK300KgS5Z0IMydu0ihN9ultyOPAd3aboVw2GYt3RzjThP057tO5aIHySOVyDLs03fVjmhHcCrYmha_reuf7ZSauZsHEBLD9iIWhdlMvBGuTe3IbEnzf06EIIrF-ta6Y_OeAni5ISn8hUVGHdGKI-WXp4TQpdP7jyMfPlpSx30O_qA3roxvD9N5LbxswwzgIpHAcIUlhT-Wr0FXVFfNY2fOqB6c8lrfU1CIkxXtt4K0TtnUzaohDxGhNK_Meni7n2xkB7J9yubpW8Bab0Wyn-znT-iD8lOQRhgNWJJRVNvJQjYu_ZMC-7mA3QQyhkT12GnUsZtD4YOEw-m9bHPm1NvkAIGDJXfAZEhYmk0GJdNKzJpqHt_3Y046LteuuPOvESxpY9wQeRzmOqhwiyC18XUa34OlneLkME6Ioi1YA_K-6vYY6cNboMnHbMGW30.VG-jsqR9ABBW7kU0c9bj9A";
$realmId = "9341455975974858"; // e.g., 4620816365...
$isSandbox = true; // Set to false for production

// 3. Build the URL
$baseUrl = $isSandbox 
    ? "https://sandbox-quickbooks.api.intuit.com" 
    : "https://sandbox-quickbooks.api.intuit.com";

$query = "select * from Customer MAXROWS 5";
$url = "{$baseUrl}/v3/company/{$realmId}/query?query=" . rawurlencode($query);

// 4. Initialize cURL (The "Browser" for your server)
$ch = curl_init($url);

curl_setopt($ch, CURLOPT_HTTPHEADER, array(
    "Authorization: Bearer " . $accessToken,
    "Accept: application/json",
    "Content-Type: application/json"
));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

// 5. Execute and Close
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

if(curl_errno($ch)){
    echo json_encode(["error" => curl_error($ch)]);
} else {
    // Pass the exact QuickBooks response back to Vue
    echo $response;
}

curl_close($ch);
?>