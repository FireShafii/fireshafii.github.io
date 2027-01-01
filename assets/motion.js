/* fireshafi.ru — only the hero entrance is authored motion.
   GSAP is loaded from the local vendor folder; sections below the fold stay still. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var gsap = window.gsap;
  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };

  function finish() {
    window.__motionReady = true;
    root.classList.remove("motion-js");
  }

  function displayedNumber(text) {
    var cleaned = String(text || "").replace(/[^\d-]/g, "");
    var value = parseFloat(cleaned);
    return isFinite(value) ? value : 0;
  }

  function formatCount(value, suffix) {
    return Math.round(value).toLocaleString("ru-RU") + suffix;
  }

  function readCounters() {
    return $$(".hero .stat b[data-count]").map(function (element) {
      var endValue = parseFloat(element.getAttribute("data-count"));
      if (!isFinite(endValue)) return null;
      return {
        element: element,
        end: endValue,
        suffix: element.getAttribute("data-suffix") || ""
      };
    }).filter(Boolean);
  }

  function resetCounters(counters) {
    counters.forEach(function (counter) {
      counter.element.textContent = formatCount(0, counter.suffix);
    });
  }

  function finalizeCounters() {
    readCounters().forEach(function (counter) {
      counter.element.textContent = formatCount(counter.end, counter.suffix);
    });
  }

  function tokenizeHeading(heading) {
    var tokens = [];
    var pendingSpace = false;

    function addText(value, emphasized) {
      var parts = String(value).match(/\s+|\S+/g) || [];
      parts.forEach(function (part) {
        if (/^\s+$/.test(part)) {
          pendingSpace = true;
          return;
        }
        tokens.push({
          text: part,
          em: emphasized,
          spaceBefore: pendingSpace && tokens.length > 0
        });
        pendingSpace = false;
      });
    }

    function walk(node, emphasized) {
      for (var child = node.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 3) {
          addText(child.nodeValue, emphasized);
        } else if (child.nodeType === 1) {
          walk(child, emphasized || child.nodeName.toLowerCase() === "em");
        }
      }
    }

    walk(heading, false);
    return tokens;
  }

  function measureHeadingLines(heading, tokens) {
    var fragment = document.createDocumentFragment();
    var spans = [];

    tokens.forEach(function (token, index) {
      if (index > 0 && token.spaceBefore) {
        fragment.appendChild(document.createTextNode(" "));
      }
      var span = document.createElement("span");
      span.textContent = token.text;
      fragment.appendChild(span);
      spans.push(span);
    });

    heading.textContent = "";
    heading.appendChild(fragment);

    var lines = [];
    var lineTop = null;
    tokens.forEach(function (token, index) {
      var top = spans[index].getBoundingClientRect().top;
      if (lineTop === null || Math.abs(top - lineTop) > 1.5) {
        lines.push([]);
        lineTop = top;
      }
      lines[lines.length - 1].push(token);
    });
    return lines;
  }

  function headingLineFragment(lines) {
    var fragment = document.createDocumentFragment();

    lines.forEach(function (line) {
      var lineElement = document.createElement("span");
      lineElement.className = "hero-line";
      var inner = document.createElement("span");
      inner.className = "hero-line__inner";

      var emitted = false;
      var index = 0;
      while (index < line.length) {
        var token = line[index];
        if (token.em) {
          if (emitted && token.spaceBefore) {
            inner.appendChild(document.createTextNode(" "));
          }
          var emphasis = document.createElement("em");
          var firstEm = true;
          while (index < line.length && line[index].em) {
            var emToken = line[index];
            if (!firstEm && emToken.spaceBefore) {
              emphasis.appendChild(document.createTextNode(" "));
            }
            emphasis.appendChild(document.createTextNode(emToken.text));
            firstEm = false;
            emitted = true;
            index++;
          }
          inner.appendChild(emphasis);
        } else {
          if (emitted && token.spaceBefore) {
            inner.appendChild(document.createTextNode(" "));
          }
          inner.appendChild(document.createTextNode(token.text));
          emitted = true;
          index++;
        }
      }

      /* Keeps a readable space between block lines for assistive tech. */
      inner.appendChild(document.createTextNode(" "));
      lineElement.appendChild(inner);
      fragment.appendChild(lineElement);
    });

    return fragment;
  }

  /* Calculator feedback: the page's own recalc() calls this with the final total.
     It rolls the visible sum from its current value to the new one. */
  window.__motionCount = function (element, value, format) {
    if (!element) return;
    if (element.__motionTween) {
      element.__motionTween.kill();
      element.__motionTween = null;
    }
    if (!gsap || reduceMotion.matches) {
      element.textContent = format(value);
      return;
    }

    var startValue = displayedNumber(element.textContent);
    var state = { value: startValue };

    element.__motionTween = gsap.to(state, {
      value: value,
      duration: 0.42,
      ease: "power2.out",
      overwrite: true,
      force3D: true,
      onUpdate: function () {
        element.textContent = format(Math.round(state.value));
      },
      onComplete: function () {
        element.textContent = format(value);
        element.__motionTween = null;
      }
    });
  };

  if (!gsap || window.__motionTimedOut) {
    finish();
    return;
  }

  var motion = gsap.matchMedia();

  motion.add("(prefers-reduced-motion: reduce)", function () {
    finish();
    finalizeCounters();
  });

  motion.add("(prefers-reduced-motion: no-preference)", function () {
    /* Split the headline into its real rendered lines, so the mask reveal
       follows the old layout at every width. The original markup comes back
       when the entrance has finished. */
    var heading = $(".hero h1");
    var headingMarkup = heading ? heading.innerHTML : "";
    var headingUsesLines = false;

    function restoreHeading() {
      if (!heading || !headingUsesLines) return;
      heading.innerHTML = headingMarkup;
      headingUsesLines = false;
    }

    if (heading) {
      try {
        var headingTokens = tokenizeHeading(heading);
        if (headingTokens.length) {
          var headingLines = measureHeadingLines(heading, headingTokens);
          heading.textContent = "";
          heading.appendChild(headingLineFragment(headingLines));
          headingUsesLines = true;
        }
      } catch (error) {
        heading.innerHTML = headingMarkup;
      }
    }

    var counters = readCounters();
    resetCounters(counters);

    /* Initial states and one timeline: line masks, then the copy and proof
       cards. Only transform and opacity are tweened. */
    gsap.set(".hero-line__inner", { y: 0, yPercent: 112, force3D: true });
    gsap.set(".hero .eyebrow, .hero .lead, .hero-actions", { opacity: 0, y: 14, force3D: true });
    gsap.set(".hero .stat", { opacity: 0, y: 20, force3D: true });

    root.classList.add("motion-running");
    finish();

    var hero = gsap.timeline({
      paused: true,
      defaults: { ease: "power3.out", force3D: true },
      onComplete: function () {
        restoreHeading();
        finalizeCounters();
        root.classList.remove("motion-running");
        window.__motionEnd = window.performance ? window.performance.now() : Date.now();
      }
    });

    hero
      .to(".hero-line__inner", {
        yPercent: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: "power4.out"
      })
      .to(
        ".hero .eyebrow, .hero .lead, .hero-actions",
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.07
        },
        0.16
      )
      .to(
        ".hero .stat",
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out"
        },
        0.28
      );

    if (counters.length) {
      var countState = { progress: 0 };
      hero.to(
        countState,
        {
          progress: 1,
          duration: 0.9,
          ease: "power2.out",
          onUpdate: function () {
            counters.forEach(function (counter) {
              counter.element.textContent = formatCount(counter.end * countState.progress, counter.suffix);
            });
          },
          onComplete: function () {
            finalizeCounters();
          }
        },
        0.35
      );
    }

    /* Let the browser finish the first layout/paint before the lines move. */
    var disposed = false;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (disposed) return;
        window.__motionStart = window.performance ? window.performance.now() : Date.now();
        hero.play();
      });
    });

    /* A small magnetic response for the primary actions in the header/hero
       on precise pointers. Nothing below the first screen reacts to motion. */
    var magneticCleanups = [];
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      $$(".js-magnetic").forEach(function (element) {
        var xTo = gsap.quickTo(element, "x", { duration: 0.35, ease: "power3.out" });
        var yTo = gsap.quickTo(element, "y", { duration: 0.35, ease: "power3.out" });

        function move(event) {
          if (event.pointerType !== "mouse") return;
          var rect = element.getBoundingClientRect();
          xTo((event.clientX - rect.left - rect.width / 2) * 0.18);
          yTo((event.clientY - rect.top - rect.height / 2) * 0.18 - 1);
        }

        function enter() {
          xTo(0);
          yTo(-1);
        }

        function leave() {
          xTo(0);
          yTo(0);
        }

        element.addEventListener("pointerenter", enter);
        element.addEventListener("pointermove", move);
        element.addEventListener("pointerleave", leave);
        magneticCleanups.push(function () {
          element.removeEventListener("pointerenter", enter);
          element.removeEventListener("pointermove", move);
          element.removeEventListener("pointerleave", leave);
        });
      });
    }

    return function () {
      disposed = true;
      if (hero) hero.kill();
      root.classList.remove("motion-running");
      restoreHeading();
      finalizeCounters();
      magneticCleanups.forEach(function (cleanup) {
        cleanup();
      });
    };
  });
})();
