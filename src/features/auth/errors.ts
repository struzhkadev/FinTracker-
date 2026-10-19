/**
 * Firebase отдаёт коды ошибок в виде `auth/email-already-in-use` (иногда без
 * префикса), а показывать пользователю нужно человеческий текст. Держим
 * соответствие в одном месте, чтобы экраны не дублировали формулировки.
 */

const MESSAGES: Record<string, string> = {
  'email-already-in-use': 'Этот email уже зарегистрирован. Войдите или восстановите пароль.',
  'invalid-email': 'Проверьте адрес почты — он выглядит некорректно.',
  'missing-email': 'Введите адрес почты.',
  'weak-password': 'Слишком простой пароль: нужно минимум 6 символов.',
  'missing-password': 'Введите пароль.',
  // Firebase намеренно не уточняет, что именно неверно, — и мы не подсказываем.
  'invalid-credential': 'Неверный email или пароль.',
  'invalid-login-credentials': 'Неверный email или пароль.',
  'user-not-found': 'Неверный email или пароль.',
  'wrong-password': 'Неверный email или пароль.',
  'user-disabled': 'Этот аккаунт заблокирован.',
  'too-many-requests': 'Слишком много попыток. Подождите несколько минут и попробуйте снова.',
  'network-request-failed': 'Нет соединения с интернетом. Проверьте сеть и попробуйте снова.',
  'operation-not-allowed': 'Этот способ входа выключен в настройках проекта Firebase.',
  'requires-recent-login': 'Нужно войти заново, чтобы выполнить это действие.',
  'internal-error': 'Внутренняя ошибка Firebase. Попробуйте ещё раз.',
  // Самая частая ошибка при входе через Google на адрес, занятый паролем.
  'account-exists-with-different-credential':
    'Этот адрес уже привязан к аккаунту с паролем. Войдите по email и паролю — или используйте другой Google-аккаунт.',
  'credential-already-in-use': 'Этот аккаунт уже привязан к другому пользователю.',
  'email-change-needs-verification':
    'Подтвердите новую почту по ссылке из письма, затем войдите снова.',
  'play-services-not-available':
    'На устройстве нет Google Play Services — вход через Google недоступен.',
  'provider-already-linked': 'Этот способ входа уже привязан к аккаунту.',
  'no-current-user': 'Сессия истекла. Войдите заново.',
  'cancelled': 'Вход отменён.',
};

export function toAuthErrorMessage(cause: unknown): string {
  if (cause !== null && typeof cause === 'object' && 'code' in cause) {
    const raw = String((cause as { code?: unknown }).code ?? '');
    const code = raw.replace(/^auth\//, '');
    const known = MESSAGES[code];
    if (known) return known;
  }

  if (cause instanceof Error && cause.message) {
    return cause.message;
  }

  return 'Не получилось. Попробуйте ещё раз.';
}
