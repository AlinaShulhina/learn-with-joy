const prices = {
  school: {
    trial: { title: "Перше ознайомче заняття", lessons: 1, individual: 150, group: 150 },
    course: { title: "Курс із 10 занять", lessons: 10, individual: 2500, group: 2000 },
    single: { title: "Постійні заняття з разовою оплатою", lessons: 1, individual: 300, group: 240 }
  },
  nmt: {
    trial: { title: "Перше ознайомче заняття (діагностика знань)", lessons: 1, individual: 150, group: 150 },
    course: { title: "Курс із 10 занять", lessons: 10, individual: 3200, group: 2560 },
    single: { title: "Постійні заняття з разовою оплатою", lessons: 1, individual: 380, group: 304 }
  }
};

const formatButtons = [...document.querySelectorAll(".segment")];
const tariffSelect = document.querySelector("#calc-tariff");
const calcSubject = document.querySelector("#calc-subject");
const calcProgram = document.querySelector("#calc-program");
const priceTotal = document.querySelector("#price-total");
const pricePerLesson = document.querySelector("#price-per-lesson");
const priceSaving = document.querySelector("#price-saving");
const groupNote = document.querySelector(".calc-group-note");
const registrationForm = document.querySelector("#registration-form");
const toast = document.querySelector("#toast");
const WEB3FORMS_ACCESS_KEY = "df1ef077-ebb7-43f5-827e-8529c919beca";
let selectedFormat = "individual";
let toastTimer;

async function submitWeb3Forms(payload) {
  const response = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok || result.success !== true) {
    throw new Error(result.message || "Не вдалося надіслати заявку.");
  }
}

function isValidUkrainianPhone(value) {
  return /^(?:\+380[2-9]|0[2-9])\d{8}$/.test(value.trim());
}

function isValidTelegramUsername(value) {
  return /^@[A-Za-z][A-Za-z0-9_]{4,31}$/.test(value.trim());
}

function setToastMessage(title, message, icon) {
  if (!toast) {
    console.error("Form status message element is missing.");
    return false;
  }
  const heading = toast.querySelector("b");
  const subtitle = toast.querySelector(".toast-copy span");
  const iconElement = toast.querySelector(".toast-icon");
  if (!heading || !subtitle || !iconElement) {
    console.error("Form status message markup is incomplete.");
    return false;
  }
  heading.textContent = title;
  subtitle.textContent = message;
  iconElement.textContent = icon;
  return true;
}

function updateCalculator() {
  const tariff = prices[calcProgram.value][tariffSelect.value];
  const total = tariff[selectedFormat];
  const perLesson = total / tariff.lessons;
  priceTotal.innerHTML = `${total.toLocaleString("uk-UA")} <small>грн</small>`;
  pricePerLesson.innerHTML = `${perLesson.toLocaleString("uk-UA")} грн <span>/ заняття</span>`;
  const paymentSinglePrice = document.querySelector("#payment-single-price");
  const paymentSingleCaption = document.querySelector("#payment-single-caption");
  const paymentCoursePrice = document.querySelector("#payment-course-price");
  if (paymentSinglePrice) {
    paymentSinglePrice.textContent = `${prices[calcProgram.value].single[selectedFormat].toLocaleString("uk-UA")} грн`;
  }
  if (paymentSingleCaption) {
    paymentSingleCaption.textContent = selectedFormat === "group"
      ? "У групі — зі знижкою 20%"
      : `Індивідуально — від ${prices[calcProgram.value].single.individual.toLocaleString("uk-UA")} грн`;
  }
  if (paymentCoursePrice) {
    paymentCoursePrice.textContent = `${prices[calcProgram.value].course[selectedFormat].toLocaleString("uk-UA")} грн`;
  }
  groupNote.hidden = selectedFormat !== "group";
  priceSaving.hidden = tariffSelect.value !== "course";
  const singleTariff = prices[calcProgram.value].single;
  const courseTariff = prices[calcProgram.value].course;
  const courseSaving = (singleTariff[selectedFormat] / singleTariff.lessons) * courseTariff.lessons - courseTariff[selectedFormat];
  priceSaving.textContent = `✨ Економія ${courseSaving.toLocaleString("uk-UA")} грн з курсом`;
}

function formTariffKey(value) {
  if (value.includes("діагностика")) return "trial";
  if (value.includes("Курс із 10")) return "course";
  if (value.includes("разовою оплатою")) return "single";
  return "trial";
}

function setFormTariff(key, format) {
  if (!registrationForm) return;
  const programField = registrationForm.elements.program;
  const formTariff = registrationForm.elements.tariff;
  if (!programField || !formTariff) return;
  const tariff = prices[programField.value.startsWith("Підготовка") ? "nmt" : "school"][key];
  const price = tariff[format].toLocaleString("uk-UA").replace(/[\u00a0\u202f]/g, " ");
  const value = `${tariff.title} — ${price} грн`;
  let option = [...formTariff.options].find((item) => item.value === value);
  if (!option) {
    option = new Option(value, value);
    formTariff.add(option);
  }
  formTariff.value = value;
}

function syncFormFromCalculator() {
  if (!registrationForm) return;
  const subjectField = registrationForm.elements.subject;
  const formatField = registrationForm.elements.format;
  const programField = registrationForm.elements.program;
  if (!subjectField || !formatField || !programField || !calcSubject || !calcProgram) return;
  subjectField.value = calcSubject.value;
  formatField.value = selectedFormat === "group" ? "У групі" : "Індивідуально";
  programField.value = calcProgram.value === "nmt"
    ? "Підготовка до НМТ (вища інтенсивність)"
    : "Шкільна програма (1–11 класи)";
  setFormTariff(tariffSelect.value, selectedFormat);
}

function showGlobalToast() {
  if (!setToastMessage("Анкету успішно надіслано!", "Дякуємо! Ми отримали ваші дані та зв’яжемося з вами найближчим часом.", "✓")) return;
  toast.classList.remove("error");
  toast.classList.add("success", "visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 10000);
}

function showGlobalErrorToast(message) {
  if (!setToastMessage("Не вдалося надіслати", message, "!")) return;
  toast.classList.remove("success");
  toast.classList.add("visible", "error");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("visible", "error");
    const iconElement = toast.querySelector(".toast-icon");
    if (iconElement) iconElement.textContent = "✓";
  }, 6000);
}

if (registrationForm) {
const formatField = registrationForm.elements.format;
if (formatField) formatField.addEventListener("change", () => {
  const format = registrationForm.elements.format.value === "У групі" ? "group" : "individual";
  setFormTariff(formTariffKey(registrationForm.elements.tariff.value), format);
});
const tariffField = registrationForm.elements.tariff;
if (tariffField) tariffField.addEventListener("change", (event) => {
  const value = event.currentTarget.value;
  if (value.endsWith("2 000 грн") || value.endsWith("240 грн") || value.endsWith("2 560 грн") || value.endsWith("304 грн")) {
    registrationForm.elements.format.value = "У групі";
  } else if (!value.endsWith("150 грн")) {
    registrationForm.elements.format.value = "Індивідуально";
  }
});
const programField = registrationForm.elements.program;
if (programField) programField.addEventListener("change", () => {
  setFormTariff(formTariffKey(registrationForm.elements.tariff.value), selectedFormat);
});

const gradeSelect = registrationForm.elements.child_age;
const nmtSuggestion = document.querySelector("#nmt-suggestion");
if (gradeSelect) gradeSelect.addEventListener("change", () => {
  const grade = gradeSelect.value;
  const seniorClass = grade === "10 клас" || grade === "11 клас";
  if (nmtSuggestion) nmtSuggestion.hidden = !seniorClass;
  if (seniorClass) {
    registrationForm.elements.program.value = "Підготовка до НМТ (вища інтенсивність)";
    setFormTariff(formTariffKey(registrationForm.elements.tariff.value), selectedFormat);
  }
  validateField(gradeSelect);
});

formatButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedFormat = button.dataset.format;
    formatButtons.forEach((item) => item.classList.toggle("active", item === button));
    updateCalculator();
  });
});
if (tariffSelect) tariffSelect.addEventListener("change", updateCalculator);
if (calcProgram) calcProgram.addEventListener("change", () => {
  registrationForm.elements.program.value = calcProgram.value === "nmt"
    ? "Підготовка до НМТ (вища інтенсивність)"
    : "Шкільна програма (1–11 класи)";
  updateCalculator();
});

const chooseTariffButton = document.querySelector("#choose-tariff");
if (chooseTariffButton) chooseTariffButton.addEventListener("click", () => {
  syncFormFromCalculator();
  document.querySelector("#register").scrollIntoView({ behavior: "smooth" });
  registrationForm.elements.parent_name.focus({ preventScroll: true });
});

document.querySelectorAll("[data-format-link]").forEach((link) => {
  link.addEventListener("click", () => {
    selectedFormat = link.dataset.format;
    formatButtons.forEach((button) => button.classList.toggle("active", button.dataset.format === selectedFormat));
    updateCalculator();
  });
});

document.querySelectorAll(".answer-options button").forEach((button) => {
  button.addEventListener("click", () => {
    const correct = button.dataset.answer === "12";
    document.querySelectorAll(".answer-options button").forEach((answer) => {
      answer.classList.remove("selected", "correct", "incorrect");
    });
    button.classList.add(correct ? "correct" : "incorrect");
    const feedback = document.querySelector(".board-feedback");
    feedback.textContent = correct ? "Так! 7 + 5 = 12. Чудова робота! 🎉" : "Майже! Спробуй ще раз — у тебе вийде 💜";
    feedback.classList.toggle("success", correct);
  });
});

function showToast() {
  if (!setToastMessage("Заявку успішно надіслано!", "Дякуємо! Ми отримали ваші дані та зв’яжемося з вами найближчим часом.", "✓")) return;
  toast.classList.remove("error");
  toast.classList.add("success", "visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 10000);
}

function showErrorToast(message) {
  if (!setToastMessage("Не вдалося надіслати", message, "!")) return;
  toast.classList.remove("success");
  toast.classList.add("visible", "error");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("visible", "error");
    const iconElement = toast.querySelector(".toast-icon");
    if (iconElement) iconElement.textContent = "✓";
  }, 6000);
}

const validationRules = {
  parent_name: (value) => {
    const trimmed = value.trim();
    if (!trimmed) return "Введіть ім’я одного з батьків.";
    if (trimmed.length < 2) return "Ім’я має містити щонайменше 2 символи.";
    if (!/^[A-Za-zА-Яа-яІіЇїЄєҐґ]+(?:[ '’ʼ-][A-Za-zА-Яа-яІіЇїЄєҐґ]+)*$/u.test(trimmed)) return "Використовуйте літери, пробіл, апостроф або дефіс.";
    return "";
  },
  child_age: (value) => {
    const trimmed = value.trim();
    if (!trimmed) return "Вкажіть вік або клас дитини.";
    const ageMatch = trimmed.match(/^(?:вік\s*)?(\d{1,2})(?:\s*(?:рок(?:и|ів)?|р\.))?$/iu);
    if (ageMatch) {
      const age = Number(ageMatch[1]);
      if (age >= 5 && age <= 18) return "";
      return "Вкажіть реальний вік від 5 до 18 років.";
    }
    const classMatch = trimmed.match(/^(\d{1,2})\s*(?:клас(?:у|і)?|кл\.)$/iu);
    if (classMatch) {
      const grade = Number(classMatch[1]);
      if (grade >= 1 && grade <= 11) return "";
    }
    return "Вкажіть вік від 5 до 18 років або клас від 1 до 11.";
  },
  parent_contact: (value) => {
    const contact = value.trim();
    if (!contact) return "Введіть номер телефону або нік у Telegram.";
    if (!isValidUkrainianPhone(contact) && !isValidTelegramUsername(contact)) {
      return "Введіть номер у форматі 0XXXXXXXXX або +380XXXXXXXXX чи нік @username.";
    }
    return "";
  },
  parent_email: (value) => {
    if (!value.trim()) return "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(value.trim())) return "Введіть коректну пошту: name@domain.com.";
    return "";
  }
};

function validateField(field) {
  const rule = validationRules[field.name];
  if (!rule) return true;
  const error = rule(field.value);
  const errorElement = document.querySelector(`#${field.name}-error`);
  field.classList.toggle("invalid", Boolean(error));
  field.setAttribute("aria-invalid", String(Boolean(error)));
  if (errorElement) errorElement.textContent = error;
  return !error;
}

["parent_name", "child_age", "parent_contact", "parent_email"].forEach((name) => {
  const field = registrationForm.elements[name];
  if (!field) return;
  field.addEventListener("blur", () => validateField(field));
  field.addEventListener("input", () => {
    if (name === "parent_contact" && !field.value.trimStart().startsWith("@")) {
      field.value = field.value.replace(/[^\d+]/g, "");
    }
    if (field.classList.contains("invalid")) validateField(field);
  });
});

registrationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const requiredFieldNames = ["parent_name", "child_age", "parent_contact", "program", "subject", "format", "tariff"];
  if (requiredFieldNames.some((name) => !registrationForm.elements[name])) {
    console.error("Parent form is missing a required field.");
    showErrorToast("Не вдалося перевірити форму. Оновіть сторінку та спробуйте ще раз.");
    return;
  }
  const fields = ["parent_name", "child_age", "parent_contact", "parent_email"]
    .map((name) => registrationForm.elements[name])
    .filter(Boolean);
  const isValid = fields.map(validateField).every(Boolean);
  if (!isValid) {
    const firstInvalid = fields.find((field) => field.classList.contains("invalid"));
    firstInvalid?.focus();
    return;
  }
  const submitButton = registrationForm.querySelector('button[type="submit"]');
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.innerHTML = "Надсилаємо…";
  }
  try {
    const formData = new FormData(registrationForm);
    const selectedTariffName = formData.get("tariff");
    const tariffKey = selectedTariffName.includes("Курс із 10")
      ? "course"
      : selectedTariffName.includes("разовою оплатою") ? "single" : "trial";
    const chosenFormat = formData.get("format") === "У групі" ? "group" : "individual";
    const programKey = formData.get("program").startsWith("Підготовка") ? "nmt" : "school";
    const amount = prices[programKey][tariffKey][chosenFormat];
    const payload = {
      access_key: WEB3FORMS_ACCESS_KEY,
      subject: "Нова заявка — Learn with Joy",
      from_name: "Learn with Joy",
      "Ім’я батьків": formData.get("parent_name"),
      "Клас дитини": formData.get("child_age"),
      "Телефон або Telegram": formData.get("parent_contact"),
      "Email": formData.get("parent_email") || "Не вказано",
      "Предмет": formData.get("subject"),
      "Формат занять": formData.get("format"),
      "Програма навчання": formData.get("program"),
      "Тариф": formData.get("tariff"),
      "Сума в грн": String(amount)
    };
    await submitWeb3Forms(payload);
    registrationForm.reset();
    fields.forEach((field) => {
      field.classList.remove("invalid");
      field.setAttribute("aria-invalid", "false");
      const errorElement = document.querySelector(`#${field.name}-error`);
      if (errorElement) errorElement.textContent = "";
    });
    showToast();
  } catch (error) {
    showErrorToast(error.message || "Перевірте з’єднання та спробуйте ще раз.");
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Хочу на пробний урок <span aria-hidden="true">↗</span>';
    }
  }
});

}

const teacherForm = document.querySelector("#teacher-form");
if (teacherForm) {
  const teacherRules = {
    teacher_name: (value) => {
      const name = value.trim();
      if (!name) return "Введіть ім’я та прізвище.";
      if (name.replace(/\s/g, "").length < 2) return "Ім’я має містити щонайменше 2 літери.";
      return /^[A-Za-zА-Яа-яІіЇїЄєҐґ]+(?:[ '’ʼ-][A-Za-zА-Яа-яІіЇїЄєҐґ]+)*$/u.test(name) ? "" : "Використовуйте літери, пробіл, апостроф або дефіс.";
    },
    teacher_phone: (value) => {
      const phone = value.trim();
      if (!phone) return "Введіть український номер телефону.";
      if (isValidUkrainianPhone(phone)) return "";
      return "Введіть номер у форматі 0XXXXXXXXX або +380XXXXXXXXX.";
    },
    teacher_contact: (value) => {
      const contact = value.trim();
      if (!contact) return "Вкажіть Email або нік у Telegram.";
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(contact);
      const telegramValid = isValidTelegramUsername(contact);
      return emailValid || telegramValid ? "" : "Введіть коректний Email або нік Telegram, наприклад @username.";
    },
    experience: (value) => {
      if (!value.trim()) return "Коротко розкажіть про досвід або поставте запитання.";
      if (value.trim().length < 10) return "Опишіть досвід щонайменше у 10 символах.";
      return "";
    }
  };

  function validateTeacherField(field) {
    const rule = teacherRules[field.name];
    if (!rule) return true;
    const error = rule(field.value);
    const errorElement = document.querySelector(`#${field.name}-error`);
    field.classList.toggle("invalid", Boolean(error));
    field.setAttribute("aria-invalid", String(Boolean(error)));
    if (errorElement) errorElement.textContent = error;
    return !error;
  }

  ["teacher_name", "teacher_phone", "teacher_contact", "experience"].forEach((name) => {
    const field = teacherForm.elements[name];
    if (!field) return;
    field.addEventListener("blur", () => validateTeacherField(field));
    field.addEventListener("input", () => {
      if (name === "teacher_phone") field.value = field.value.replace(/[^\d+]/g, "");
      if (field.classList.contains("invalid")) validateTeacherField(field);
    });
  });

  teacherForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const fields = ["teacher_name", "teacher_phone", "teacher_contact", "experience"]
      .map((name) => teacherForm.elements[name]);
    if (fields.some((field) => !field) || !teacherForm.elements.subject || !teacherForm.querySelector('input[name="categories"]')) {
      console.error("Teacher form is missing a required field.");
      showGlobalErrorToast("Не вдалося перевірити форму. Оновіть сторінку та спробуйте ще раз.");
      return;
    }
    const valid = fields.map(validateTeacherField).every(Boolean);
    const categories = [...teacherForm.querySelectorAll('input[name="categories"]:checked')].map((item) => item.value);
    const categoryError = document.querySelector("#categories-error");
    if (!categories.length) {
      if (categoryError) categoryError.textContent = "Оберіть хоча б один напрямок роботи.";
    } else if (categoryError) {
      categoryError.textContent = "";
    }
    if (!valid || !categories.length) {
      (fields.find((field) => field.classList.contains("invalid")) || teacherForm.querySelector('input[name="categories"]'))?.focus();
      return;
    }

    const submitButton = teacherForm.querySelector('button[type="submit"]');
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Надсилаємо анкету…";
    }
    try {
      const formData = new FormData(teacherForm);
      const payload = {
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: "Нова анкета викладача — Learn with Joy",
        from_name: "Learn with Joy",
        "Ім’я та прізвище": formData.get("teacher_name"),
        "Телефон": formData.get("teacher_phone"),
        "Email або Telegram": formData.get("teacher_contact"),
        "Предмет викладання": formData.get("subject"),
        "Категорія учнів / напрямок": categories.join(", "),
        "Досвід та інформація про себе": formData.get("experience")
      };
      await submitWeb3Forms(payload);
      teacherForm.reset();
      fields.forEach((field) => {
        field.classList.remove("invalid");
        field.setAttribute("aria-invalid", "false");
        const errorElement = document.querySelector(`#${field.name}-error`);
        if (errorElement) errorElement.textContent = "";
      });
      showGlobalToast();
    } catch (error) {
      showGlobalErrorToast(error.message || "Перевірте з’єднання та спробуйте ще раз.");
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Надіслати анкету <span aria-hidden="true">↗</span>';
      }
    }
  });
}

if (toast) {
  const toastClose = toast.querySelector("button");
  if (toastClose) toastClose.addEventListener("click", () => toast.classList.remove("visible"));
}

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });
  mainNav.querySelectorAll("a, button").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const paymentDialog = document.querySelector("#payment-dialog");
if (paymentDialog) {
  document.querySelectorAll("[data-open-payment]").forEach((button) => {
    button.addEventListener("click", () => paymentDialog.showModal());
  });
  const closePaymentButton = paymentDialog.querySelector("[data-close-payment]");
  if (closePaymentButton) closePaymentButton.addEventListener("click", () => paymentDialog.close());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && paymentDialog.open) {
      event.preventDefault();
      paymentDialog.close();
    }
  });
  paymentDialog.addEventListener("click", (event) => {
    if (event.target === paymentDialog) paymentDialog.close();
  });
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14 });
  document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));
} else {
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
}

const currentYear = document.querySelector("#current-year");
if (currentYear) currentYear.textContent = new Date().getFullYear();
if (typeof updateCalculator === "function" && calcProgram) updateCalculator();
