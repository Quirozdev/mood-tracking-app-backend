import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from 'class-validator';

export function IsAfterOrEqualDate(
  property: string,
  validationOptions?: ValidationOptions,
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isAfterOrEqualDate',
      target: object.constructor,
      propertyName: propertyName,
      constraints: [property],
      options: validationOptions,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const [relatedPropertyName] = args.constraints as [string];
          const relatedValue = (args.object as Record<string, unknown>)[
            relatedPropertyName
          ];

          // Dont compare if only 0 or 1 date is provided
          if (relatedValue === undefined || relatedValue === null) {
            return true;
          }

          return (
            typeof value === 'string' &&
            typeof relatedValue === 'string' &&
            value >= relatedValue
          );
        },
      },
    });
  };
}
