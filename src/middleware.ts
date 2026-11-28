import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * The middleware only establishes the Clerk auth context. Protection itself
 * lives next to the data: every page, layout and server action goes through
 * `requireUserId()`, which calls `auth.protect()`. Clerk 7 recommends this
 * over path matching, because a matcher can drift from how Next.js actually
 * routes a request and leave something reachable.
 */
export default clerkMiddleware();

export const config = {
  matcher: [
    // The root decides where to send you, so it needs the auth context too.
    "/",
    // Everything except Next internals and static files.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|txt|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
