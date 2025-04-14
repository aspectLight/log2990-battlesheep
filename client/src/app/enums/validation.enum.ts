export enum ValidationErrorMessages {
    MaxLength = "Le code d'accès doit comporter 4 chiffres",
    Pattern = "Le code d'accès doit contenir uniquement des chiffres",
    Required = "Le code d'accès est requis",
}

export enum ValidationErrorType {
    Required = 'required',
    MinLength = 'minlength',
    MaxLength = 'maxlength',
    Pattern = 'pattern',
    ContainsSpace = 'containsSpace',
}

export enum JoinFormControl {
    AccessCode = 'accessCode',
    UpdateOn = 'change',
}
