const format = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
  weekday: "long",
  day: "numeric",
  month: "numeric",
  timeZone: "UTC",
});

const dateFormat = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const dayName = (day: string) => format.format(new Date(day));
export const dateName = (day: string) => dateFormat.format(new Date(day));
