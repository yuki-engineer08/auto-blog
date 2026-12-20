// CloudFront Function (viewer-request) — クリーンURL対応
//
// 目的:
//   Next.js の `output: "export"` は記事ページを `blog/<slug>.html` のように
//   拡張子つきで書き出すが、サイト内リンクは拡張子なし(`/blog/<slug>`)で生成される。
//   S3 + CloudFront はそのままでは拡張子なしパスを解決できず 403 になる。
//   この関数で viewer-request 時にURIを書き換え、クリーンURLを `.html` / `index.html`
//   に対応付ける。
//
// 対応付け:
//   /                         -> /index.html
//   /blog/2026-06-21-foo      -> /blog/2026-06-21-foo.html
//   /blog/2026-06-21-foo/     -> /blog/2026-06-21-foo.html（末尾スラッシュも許容）
//   /tags                     -> /tags.html
//   /tags/nextjs              -> /tags/nextjs.html
//   /page/2                   -> /page/2.html
//   /tags/nextjs/page/2       -> /tags/nextjs/page/2.html
//   /static/thumb-ab12.png    -> (末尾セグメントにドットあり=変更しない)
//   /images/header.jpg        -> (同上)
//   /favicon.ico              -> (同上)
//
// 注意: Next.js (`trailingSlash` 未設定 = false) は記事ページ等を
//   `blog/<slug>.html` として書き出す（`blog/<slug>/index.html` ではない）。
//   そのため末尾スラッシュ付きURIを安易に `+ "index.html"` すると
//   実在しないキーになり S3 が 403 (AccessDenied) を返す。
//   ルート "/" 以外の末尾スラッシュは取り除いてから通常の解決にかける。
//
// ランタイム: cloudfront-js-2.0（1.0でも動くよう ES5 構文に限定）
//
// ホスト正規化リダイレクト（独自ドメイン移行）:
//   Host が blog.carexcode.com 以外（旧 d3o7….cloudfront.net、apex の carexcode.com）
//   で来たアクセスは、パスとクエリを保ったまま https://blog.carexcode.com へ転送する。
//   転送判定は、下のクリーンURL書き換え（.html 補完）より前に行う。
//   REDIRECT_STATUS は動作確認中は 302、問題なければ 301 に切り替える。
var CANONICAL_HOST = "blog.carexcode.com";
var REDIRECT_STATUS = 301;

function buildQuery(querystring) {
  var parts = [];
  for (var key in querystring) {
    var entry = querystring[key];
    if (entry.multiValue) {
      for (var i = 0; i < entry.multiValue.length; i++) {
        parts.push(key + "=" + entry.multiValue[i].value);
      }
    } else if (entry.value === "" || entry.value === undefined) {
      parts.push(key);
    } else {
      parts.push(key + "=" + entry.value);
    }
  }
  return parts.length ? "?" + parts.join("&") : "";
}

function handler(event) {
  var request = event.request;
  var uri = request.uri;

  var hostHeader = request.headers.host;
  var host = hostHeader ? hostHeader.value.toLowerCase() : CANONICAL_HOST;
  if (host !== CANONICAL_HOST) {
    return {
      statusCode: REDIRECT_STATUS,
      statusDescription: REDIRECT_STATUS === 301 ? "Moved Permanently" : "Found",
      headers: {
        location: {
          value: "https://" + CANONICAL_HOST + uri + buildQuery(request.querystring),
        },
        "cache-control": {
          value: REDIRECT_STATUS === 301 ? "max-age=3600" : "no-store",
        },
      },
    };
  }

  if (uri === "/") {
    request.uri = "/index.html";
    return request;
  }

  // ルート以外の末尾スラッシュは除去して通常のパスとして扱う
  if (uri.charAt(uri.length - 1) === "/") {
    uri = uri.substring(0, uri.length - 1);
  }

  // パス末尾セグメントに拡張子(ドット)が無ければ .html を補う。
  // ドットがある場合は静的アセット等とみなしてそのまま通す。
  var lastSegment = uri.substring(uri.lastIndexOf("/") + 1);
  if (lastSegment.indexOf(".") === -1) {
    uri = uri + ".html";
  }

  request.uri = uri;
  return request;
}
