(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ================= CONFIGURACIÓN DE CONTACTO =================
  // Correo donde llegarán automáticamente los registros (vía FormSubmit.co).
  // Al publicar la página en internet, el primer envío te mandará un correo
  // de confirmación de FormSubmit; haz clic en "Activate Form" una sola vez.
  const EMAIL_USER = 'gcastro2018';
  const EMAIL_DOMAIN = 'outlook.com';
  const CONTACT_EMAIL = `${EMAIL_USER}@${EMAIL_DOMAIN}`;
  const FORM_ENDPOINT = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;
  const WHATSAPP_NUMBER = '526862561609';

  // ================= TOPBAR SCROLL STATE =================
  const topbar = document.getElementById('topbar');
  if (topbar) {
    const syncTopbar = () => {
      topbar.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', syncTopbar, { passive: true });
    syncTopbar();
  }

  // ================= ENLACE DE CORREO EN FOOTER =================
  document.querySelectorAll('[data-email-reveal]').forEach((link) => {
    link.href = `mailto:${CONTACT_EMAIL}`;
    link.textContent = CONTACT_EMAIL;
  });

  // ================= REDES SOCIALES "PRÓXIMAMENTE" =================
  const socialToast = document.querySelector('.social-toast');
  let toastTimer = null;
  document.querySelectorAll('[data-coming-soon]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const network = link.dataset.comingSoon;
      if (!network) return;
      event.preventDefault();
      if (!socialToast) return;
      socialToast.textContent = `¡Muy pronto estrenamos nuestro ${network}! Mientras tanto, escríbenos por WhatsApp o regístrate arriba.`;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        socialToast.textContent = '';
      }, 5000);
    });
  });

  // ================= REVEAL AL HACER SCROLL =================
  if (!reduceMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion-ready');
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));
  }

  // ================= PARALLAX SUAVE =================
  const depthElements = [...document.querySelectorAll('[data-depth]')];
  let framePending = false;
  const updateDepth = () => {
    const viewportMiddle = window.innerHeight / 2;
    for (const element of depthElements) {
      const bounds = element.getBoundingClientRect();
      if (bounds.bottom < -100 || bounds.top > window.innerHeight + 100) continue;
      const elementMiddle = bounds.top + bounds.height / 2;
      const progress = (elementMiddle - viewportMiddle) / Math.max(window.innerHeight, 1);
      const strength = Number(element.dataset.depth) * 60;
      const offset = Math.max(-38, Math.min(38, progress * -strength));
      element.style.setProperty('--parallax', `${offset.toFixed(1)}px`);
    }
    framePending = false;
  };
  const requestDepthUpdate = () => {
    if (framePending || reduceMotion) return;
    framePending = true;
    window.requestAnimationFrame(updateDepth);
  };
  if (!reduceMotion && depthElements.length > 0) {
    window.addEventListener('scroll', requestDepthUpdate, { passive: true });
    window.addEventListener('resize', requestDepthUpdate, { passive: true });
    requestDepthUpdate();
  }

  // ================= FORMULARIOS CON ENVÍO REAL + WHATSAPP =================
  const buildStatus = (container, type, text, actions = []) => {
    container.className = `form-status is-${type}`;
    container.replaceChildren();
    const p = document.createElement('p');
    p.textContent = text;
    container.append(p);

    if (actions.length > 0) {
      const bar = document.createElement('div');
      bar.className = 'form-status-actions';
      for (const action of actions) {
        const a = document.createElement('a');
        a.href = action.href;
        a.className = action.className;
        a.textContent = action.label;
        if (action.external) {
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
        }
        bar.append(a);
      }
      container.append(bar);
    }
  };

  document.querySelectorAll('[data-lead-form]').forEach((form) => {
    form.querySelectorAll('input, select, textarea').forEach((ctrl) => {
      ctrl.addEventListener('input', () => ctrl.classList.remove('is-invalid'));
      ctrl.addEventListener('change', () => ctrl.classList.remove('is-invalid'));
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const status = form.querySelector('.form-status');

      // Validación visual amigable
      let firstInvalid = null;
      form.querySelectorAll('[required]').forEach((field) => {
        if (!field.checkValidity()) {
          field.classList.add('is-invalid');
          if (!firstInvalid) firstInvalid = field;
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        buildStatus(status, 'error', 'Por favor completa los campos obligatorios marcados con * y acepta el consentimiento.');
        return;
      }

      const data = new FormData(form);
      // Bloqueo anti-spam honeypot
      if (String(data.get('_honey') || '').trim() !== '') {
        form.reset();
        buildStatus(status, 'success', '¡Gracias! Recibimos tu mensaje.');
        return;
      }

      const isBusiness = form.dataset.leadForm === 'business';
      const presentations = data.getAll('presentaciones');
      const presentationsText = presentations.length > 0 ? presentations.join(', ') : 'Por definir';

      const subject = isBusiness
        ? `Nuevo lead comercial MOONCHEESE — ${data.get('negocio')}`
        : `Nuevo registro de lanzamiento MOONCHEESE — ${data.get('ubicacion')}`;

      const payload = isBusiness
        ? {
            _subject: subject,
            _template: 'table',
            _captcha: 'false',
            Tipo_Formulario: 'Canal Comercial / Mayoreo',
            Nombre: String(data.get('nombre') || ''),
            Negocio: String(data.get('negocio') || ''),
            Tipo_de_Negocio: String(data.get('tipo') || ''),
            Ciudad_y_Estado: String(data.get('ubicacion') || ''),
            Telefono_WhatsApp: String(data.get('telefono') || ''),
            Correo: String(data.get('correo') || ''),
            Presentaciones_de_Interes: presentationsText,
            Mensaje: String(data.get('mensaje') || 'Sin comentario adicional'),
          }
        : {
            _subject: subject,
            _template: 'table',
            _captcha: 'false',
            Tipo_Formulario: 'Lista VIP Consumidores',
            Correo: String(data.get('correo') || ''),
            Ciudad: String(data.get('ubicacion') || ''),
            WhatsApp: String(data.get('telefono') || 'No proporcionado'),
            Interes: String(data.get('interes') || ''),
          };

      const summaryLines = isBusiness
        ? [
            'Hola MOONCHEESE, solicito información comercial de mayoreo:',
            `• Nombre: ${payload.Nombre}`,
            `• Negocio: ${payload.Negocio} (${payload.Tipo_de_Negocio})`,
            `• Ciudad: ${payload.Ciudad_y_Estado}`,
            `• Teléfono: ${payload.Telefono_WhatsApp}`,
            `• Correo: ${payload.Correo}`,
            `• Presentaciones: ${payload.Presentaciones_de_Interes}`,
            payload.Mensaje !== 'Sin comentario adicional' ? `• Comentario: ${payload.Mensaje}` : '',
          ].filter(Boolean)
        : [
            'Hola MOONCHEESE, quiero registrarme para el lanzamiento:',
            `• Correo: ${payload.Correo}`,
            `• Ciudad: ${payload.Ciudad}`,
            `• Interés: ${payload.Interes}`,
          ];

      const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(summaryLines.join('\n'))}`;
      const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summaryLines.join('\n'))}`;

      const submitBtn = form.querySelector('.form-submit');
      const submitLabel = submitBtn.querySelector('.submit-label');
      const originalLabel = submitLabel.textContent;
      submitBtn.disabled = true;
      submitLabel.textContent = 'Enviando registro...';

      // Si se abre localmente desde archivo (file://), FormSubmit bloquea el envío por seguridad de origen
      if (window.location.protocol === 'file:') {
        submitBtn.disabled = false;
        submitLabel.textContent = originalLabel;
        buildStatus(
          status,
          'info',
          'Vista previa local detectada: el envío automático al correo se activa al publicar la página en un hosting. Mientras pruebas en local, puedes enviarlo por WhatsApp o correo:',
          [
            { href: waHref, label: 'Enviar por WhatsApp ↗', className: 'status-wa-btn', external: true },
            { href: mailtoHref, label: 'Abrir correo', className: 'status-mail-btn', external: false },
          ]
        );
        return;
      }

      try {
        const response = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const result = await response.json().catch(() => ({}));
        if (!response.ok || result.success === 'false' || result.success === false) {
          throw new Error(result.message || 'No se pudo completar el envío');
        }

        form.reset();
        const successMsg = isBusiness
          ? '¡Listo! Recibimos tu solicitud comercial. Muy pronto nos pondremos en contacto contigo.'
          : '¡Registro confirmado! Ya estás en la lista de lanzamiento de MOONCHEESE.';

        const nextActions = isBusiness
          ? [{ href: waHref, label: '¿Urgente? Escribir por WhatsApp ↗', className: 'status-wa-btn', external: true }]
          : [];

        buildStatus(status, 'success', successMsg, nextActions);
      } catch (_err) {
        buildStatus(
          status,
          'error',
          'No pudimos enviar el formulario en este momento. Puedes enviarnos tus datos en un clic por WhatsApp o correo:',
          [
            { href: waHref, label: 'Enviar por WhatsApp ↗', className: 'status-wa-btn', external: true },
            { href: mailtoHref, label: 'Enviar por correo', className: 'status-mail-btn', external: false },
          ]
        );
      } finally {
        submitBtn.disabled = false;
        submitLabel.textContent = originalLabel;
      }
    });
  });

  // ================= EFECTO TILT 3D EN ESCRITORIO =================
  const canTilt = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion;
  if (!canTilt) return;

  document.querySelectorAll('.tilt-target').forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const bounds = element.getBoundingClientRect();
      const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
      const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
      const rotateY = Math.max(-6, Math.min(6, horizontal * 11));
      const rotateX = Math.max(-4, Math.min(4, vertical * -8));
      element.style.setProperty('--rotate-y', `${rotateY.toFixed(2)}deg`);
      element.style.setProperty('--rotate-x', `${rotateX.toFixed(2)}deg`);
    });
    element.addEventListener('pointerleave', () => {
      element.style.setProperty('--rotate-y', '0deg');
      element.style.setProperty('--rotate-x', '0deg');
    });
  });
})();
