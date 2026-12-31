---
title: "Sending less data: compression first, then ETags"
description: "How gzip and ETags cut what an app downloads, the order I did them in, and the cases where an ETag does not help."
date: 2026-12-31
tags: ["http", "performance", "caching"]
draft: false
---

Users pay for every kilobyte an app downloads, so I worked on sending less. I made two changes: the server now compresses its API responses, and it tags them so that a client can skip downloading what it already has.

The work is merged but not released yet, so there are no real-world numbers here.

## Check first

Before building a cache, I looked at what the server was actually sending. A request with `Accept-Encoding: gzip` came back without a `Content-Encoding` header: the responses were not compressed at all. That changed the order of the work.

```bash
curl -sS -D - -o /dev/null -H "Accept-Encoding: gzip" https://example.com/api/products
```

## Compression

The server squeezes each response before sending it, and the browser or app unpacks it automatically. JSON repeats the same field names in every item, so it shrinks well. In a test, one product list went from 20,346 bytes to 3,479, about 83% smaller.

![Before and after: the same API response at 20 KB uncompressed and 3.5 KB with gzip. The product data shown is illustrative.](/blog/compression-before-after.webp)

It is the simpler of the two changes. It helps on the first download and on changed data, and clients that already accept gzip need no update.

A few things are worth leaving alone: files and streams that are requested in ranges, very small bodies, and any client that did not ask for gzip.

## ETags

An ETag is a short fingerprint of a response. The client saves the response with its fingerprint and sends it back next time:

```http
GET /api/news
If-None-Match: W/"5d41402abc4b2a76"

HTTP/1.1 304 Not Modified
```

A `304` has no body, so the client shows its saved copy. If the news changed, the server answers `200` with the new list and a new fingerprint.

Browsers do this by themselves. A native app has to save the response, send the header and handle the `304` itself.

## Where an ETag does not help

- **A counter in the body.** If each view raises a number that the response includes, the fingerprint changes every time.
- **Freshly signed links.** A response that carries a link with a new expiry is never the same twice.
- **Data the client only asks for after it changes.** There is nothing to revalidate.

An ETag also saves data, not server work: the server still builds the response before comparing fingerprints.

## Two traps

Some Apache setups add `-gzip` to the ETag of a compressed response, and then fail to match it when it comes back. Compression and ETags need to be tested together.

A response cache is also one more copy of your data on the device. If the app keeps some content encrypted, it should not end up as plain text in the cache, so I leave it out.

## What this does not show

- The sizes come from one response, compressed in a test. They are not measurements from released software.
- How often a `304` happens depends on how often the data changes and how often people reopen a screen. I have not measured that yet.
