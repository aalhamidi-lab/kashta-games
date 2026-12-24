const format = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
  weekday: "long",
  day: "numeric",
  month: "numeric",
  timeZone: "UTC",
});

export const dayName = (day: string) => format.format(new Date(day));
