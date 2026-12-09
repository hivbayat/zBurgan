/* zBurGan — landing behaviour: header state, mobile menu, menu spy, brief form. */
(function () {
  'use strict';

  var head = document.querySelector('[data-head]');
  var nav = document.getElementById('nav');
  var burger = document.querySelector('.burger');
  var root = document.documentElement;

  /* ---- sticky header hairline ------------------------------------------ */
  var onScroll = function () {
    if (head) head.classList.toggle('is-stuck', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- mobile menu ------------------------------------------------------ */
  var closeNav = function () {
    if (!nav || !burger) return;
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    root.classList.remove('is-locked');
  };

  if (nav && burger) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      if (open) {
        closeNav();
      } else {
        nav.classList.add('is-open');
        burger.setAttribute('aria-expanded', 'true');
        burger.setAttribute('aria-label', 'Закрыть меню');
        root.classList.add('is-locked');
      }
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeNav();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeNav();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeNav();
    });
  }

  /* ---- menu spy --------------------------------------------------------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav__link'));
  var targets = links
    .map(function (link) {
      var id = link.getAttribute('href');
      var node = id && id.length > 1 ? document.querySelector(id) : null;
      return node ? { link: link, node: node } : null;
    })
    .filter(Boolean);

  if (targets.length && 'IntersectionObserver' in window) {
    var visible = new Map();

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          visible.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0);
        });

        var best = null;
        visible.forEach(function (ratio, node) {
          if (ratio > 0 && (!best || ratio > best.ratio)) best = { node: node, ratio: ratio };
        });

        if (best) {
          targets.forEach(function (item) {
            item.link.classList.toggle('is-active', item.node === best.node);
          });
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.01, 0.2, 0.5, 1] }
    );

    targets.forEach(function (item) { observer.observe(item.node); });
  }

  /* ---- brief form: composes a letter in the visitor's mail client ------- */
  var form = document.getElementById('brief');
  if (!form) return;

  var status = form.querySelector('.form__status');
  var fields = {
    name: document.getElementById('f-name'),
    contact: document.getElementById('f-contact'),
    task: document.getElementById('f-task')
  };

  var setStatus = function (text, isError) {
    if (!status) return;
    status.textContent = text;
    status.classList.toggle('is-error', Boolean(isError));
  };

  var markField = function (input, invalid) {
    var field = input && input.closest('.field');
    if (field) field.classList.toggle('has-error', invalid);
    if (input) {
      if (invalid) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
  };

  Object.keys(fields).forEach(function (key) {
    var input = fields[key];
    if (!input) return;
    input.addEventListener('input', function () {
      markField(input, false);
      setStatus('', false);
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var name = fields.name ? fields.name.value.trim() : '';
    var contact = fields.contact ? fields.contact.value.trim() : '';
    var task = fields.task ? fields.task.value.trim() : '';

    var nameOk = name.length >= 2;
    var contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact) || /^@?[a-zA-Z0-9_]{4,}$/.test(contact);

    markField(fields.name, !nameOk);
    markField(fields.contact, !contactOk);

    if (!nameOk) {
      setStatus('Напишите, как к вам обращаться.', true);
      if (fields.name) fields.name.focus();
      return;
    }
    if (!contactOk) {
      setStatus('Нужна почта вроде name@studio.ru или телеграм вида @name.', true);
      if (fields.contact) fields.contact.focus();
      return;
    }

    var subject = 'Заявка с сайта zBurGan — ' + name;
    var body = [
      'Здравствуйте! Пишу с сайта zBurGan.',
      '',
      'Имя: ' + name,
      'Связаться: ' + contact,
      '',
      'Задача:',
      task || '(не указана)'
    ].join('\n');

    var mailto = 'mailto:hello@zburgan.ru?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

    setStatus('Открываем почтовый клиент с готовым письмом…', false);
    window.location.href = mailto;

    window.setTimeout(function () {
      setStatus('Письмо готово в почтовом клиенте — осталось нажать «Отправить».', false);
    }, 900);
  });
})();
