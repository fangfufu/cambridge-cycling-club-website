(function () {
  var BLOG_ORIGIN = 'https://cambridge-cycling-club.blogspot.com';
  var FEED_BASE = BLOG_ORIGIN + '/feeds/posts/default';
  var PAGE_SIZE = 3;
  var TIMEOUT_MS = 10000;

  var feedContainer = document.getElementById('blogFeed');
  var loadMoreBtn = document.getElementById('blogLoadMore');
  var statusEl = document.getElementById('blogFeedStatus');

  if (!feedContainer) return;

  var nextStartIndex = 1;
  var totalResults = null;
  var isLoading = false;
  var callbackCounter = 0;

  function formatDate(isoString) {
    if (!isoString) return '';
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  function getPostUrl(entry) {
    if (!entry.link || !entry.link.length) return BLOG_ORIGIN + '/';
    for (var i = 0; i < entry.link.length; i++) {
      if (entry.link[i].rel === 'alternate' && entry.link[i].href) {
        return entry.link[i].href;
      }
    }
    return BLOG_ORIGIN + '/';
  }

  function getAuthorName(entry) {
    if (entry.author && entry.author.length && entry.author[0].name && entry.author[0].name.$t) {
      return entry.author[0].name.$t;
    }
    return 'Cambridge CC';
  }

  function sanitizePostHtml(rawHtml) {
    var wrapper = document.createElement('div');
    wrapper.innerHTML = rawHtml || '';

    // Remove inline font/colour styles from Blogger's WYSIWYG editor so local CSS applies
    var styledEls = wrapper.querySelectorAll('[style]');
    for (var i = 0; i < styledEls.length; i++) {
      var style = styledEls[i].style;
      style.removeProperty('font-family');
      style.removeProperty('font-size');
      style.removeProperty('color');
      style.removeProperty('background-color');
      if (!styledEls[i].getAttribute('style')) {
        styledEls[i].removeAttribute('style');
      }
    }

    // Ensure images are responsive and don't force oversized dimensions
    var imgs = wrapper.querySelectorAll('img');
    for (var j = 0; j < imgs.length; j++) {
      imgs[j].removeAttribute('width');
      imgs[j].removeAttribute('height');
      imgs[j].loading = 'lazy';
    }

    // Open external links in a new tab safely
    var links = wrapper.querySelectorAll('a[href]');
    for (var k = 0; k < links.length; k++) {
      links[k].setAttribute('target', '_blank');
      links[k].setAttribute('rel', 'noopener');
    }

    return wrapper;
  }

  function renderPost(entry) {
    var titleText = (entry.title && entry.title.$t) ? entry.title.$t : 'Club Update';
    var postUrl = getPostUrl(entry);
    var publishedText = formatDate(entry.published && entry.published.$t);
    var authorName = getAuthorName(entry);
    var rawHtml = (entry.content && entry.content.$t) || (entry.summary && entry.summary.$t) || '';

    var article = document.createElement('article');
    article.className = 'card blog-post-card';

    // Header
    var header = document.createElement('div');
    header.className = 'card-header blog-post-header';

    var h3 = document.createElement('h3');
    h3.className = 'blog-post-title';
    var titleLink = document.createElement('a');
    titleLink.href = postUrl;
    titleLink.target = '_blank';
    titleLink.rel = 'noopener';
    titleLink.textContent = titleText;
    h3.appendChild(titleLink);
    header.appendChild(h3);

    var meta = document.createElement('div');
    meta.className = 'blog-post-meta';
    if (publishedText) {
      var dateSpan = document.createElement('span');
      dateSpan.innerHTML = '<i class="fa fa-calendar-o" aria-hidden="true"></i> ';
      dateSpan.appendChild(document.createTextNode(publishedText));
      meta.appendChild(dateSpan);
    }
    var authorSpan = document.createElement('span');
    authorSpan.innerHTML = '<i class="fa fa-user-o" aria-hidden="true"></i> ';
    authorSpan.appendChild(document.createTextNode(authorName));
    meta.appendChild(authorSpan);
    header.appendChild(meta);

    article.appendChild(header);

    // Body
    var body = document.createElement('div');
    body.className = 'card-body blog-post-content';
    var contentNodes = sanitizePostHtml(rawHtml);
    while (contentNodes.firstChild) {
      body.appendChild(contentNodes.firstChild);
    }
    article.appendChild(body);

    // Footer
    var footer = document.createElement('div');
    footer.className = 'card-footer blog-post-footer';

    var tagsWrap = document.createElement('div');
    tagsWrap.className = 'blog-post-tags';
    if (entry.category && entry.category.length) {
      for (var c = 0; c < entry.category.length; c++) {
        var term = entry.category[c].term;
        if (term) {
          var badge = document.createElement('span');
          badge.className = 'badge badge-gray';
          badge.textContent = term;
          tagsWrap.appendChild(badge);
        }
      }
    }
    footer.appendChild(tagsWrap);

    var readLink = document.createElement('a');
    readLink.href = postUrl;
    readLink.target = '_blank';
    readLink.rel = 'noopener';
    readLink.className = 'blog-post-permalink';
    readLink.innerHTML = 'View on Blogspot <i class="fa fa-external-link" aria-hidden="true"></i>';
    footer.appendChild(readLink);

    article.appendChild(footer);
    return article;
  }

  function updateControls() {
    if (!loadMoreBtn) return;
    if (totalResults !== null && nextStartIndex > totalResults) {
      loadMoreBtn.style.display = 'none';
      if (statusEl) {
        statusEl.textContent = 'Showing all ' + totalResults + ' posts.';
      }
    } else {
      loadMoreBtn.style.display = 'inline-flex';
      loadMoreBtn.disabled = false;
      loadMoreBtn.innerHTML = '<i class="fa fa-plus-circle" aria-hidden="true"></i> Load more posts';
      if (statusEl && totalResults !== null) {
        var shown = Math.min(nextStartIndex - 1, totalResults);
        statusEl.textContent = 'Showing ' + shown + ' of ' + totalResults + ' posts';
      }
    }
  }

  function showError(isInitial) {
    if (isInitial) {
      feedContainer.innerHTML =
        '<article class="card"><div class="card-body" style="text-align: center; padding: 2.5rem 1.5rem;">' +
        '<p style="color: var(--text-muted); margin-bottom: 1rem;">Unable to load the club blog feed right now.</p>' +
        '<a href="' + BLOG_ORIGIN + '/" target="_blank" rel="noopener" class="btn btn-primary btn-sm">' +
        '<i class="fa fa-external-link" aria-hidden="true"></i> Visit cambridge-cycling-club.blogspot.com</a>' +
        '</div></article>';
    } else if (statusEl) {
      statusEl.textContent = 'Could not load more posts. Please try again or visit Blogspot directly.';
    }
    if (loadMoreBtn) {
      loadMoreBtn.disabled = false;
      loadMoreBtn.innerHTML = '<i class="fa fa-refresh" aria-hidden="true"></i> Retry loading posts';
    }
  }

  function loadPosts() {
    if (isLoading) return;
    isLoading = true;
    var isInitial = nextStartIndex === 1;

    if (loadMoreBtn && !isInitial) {
      loadMoreBtn.disabled = true;
      loadMoreBtn.innerHTML = '<i class="fa fa-spinner fa-spin" aria-hidden="true"></i> Loading...';
    }

    var cbName = '__cccBlogFeedCb_' + (++callbackCounter);
    var script = document.createElement('script');
    var timer = null;

    function cleanup() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      if (window[cbName]) {
        delete window[cbName];
      }
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      isLoading = false;
    }

    window[cbName] = function (data) {
      cleanup();
      if (!data || !data.feed) {
        showError(isInitial);
        return;
      }

      if (isInitial) {
        feedContainer.innerHTML = '';
      }

      if (data.feed.openSearch$totalResults && data.feed.openSearch$totalResults.$t) {
        totalResults = parseInt(data.feed.openSearch$totalResults.$t, 10);
      }

      var entries = data.feed.entry || [];
      for (var i = 0; i < entries.length; i++) {
        feedContainer.appendChild(renderPost(entries[i]));
      }

      if (entries.length === 0 && isInitial) {
        feedContainer.innerHTML =
          '<article class="card"><div class="card-body"><p style="color: var(--text-muted); margin: 0;">No blog posts found.</p></div></article>';
      }

      nextStartIndex += entries.length;
      if (entries.length < PAGE_SIZE && totalResults === null) {
        totalResults = nextStartIndex - 1;
      }

      updateControls();
    };

    script.onerror = function () {
      cleanup();
      showError(isInitial);
    };

    timer = setTimeout(function () {
      cleanup();
      showError(isInitial);
    }, TIMEOUT_MS);

    script.src =
      FEED_BASE +
      '?alt=json-in-script' +
      '&callback=' + encodeURIComponent(cbName) +
      '&start-index=' + nextStartIndex +
      '&max-results=' + PAGE_SIZE;

    document.body.appendChild(script);
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener('click', loadPosts);
  }

  loadPosts();
})();
