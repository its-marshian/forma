export enum RouterType {
    APP = 'app',
    PAGES = 'pages',
    /** Expo Router (mobile apps): `app/_layout.tsx`, root HTML in `app/+html.tsx`. */
    EXPO = 'expo',
}

export type RouterConfig = {
    type: RouterType;
    basePath: string;
};
