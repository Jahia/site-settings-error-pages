import React from 'react';

export const Button = ({label, isDisabled, size, variant, ...props}) => (
    <button type="button" disabled={isDisabled} data-size={size} data-variant={variant} {...props}>{label}</button>
);
export const Header = ({title, mainActions}) => <header><h1>{title}</h1>{mainActions}</header>;
export const LayoutContent = ({header, children}) => <div>{header}{children}</div>;
export const Paper = ({children}) => <section>{children}</section>;
